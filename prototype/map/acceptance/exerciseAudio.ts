// AUDIO (audio-v1). The director runs with a clock of its own; what it tells the speaker is what a player would hear.
// Expected values are the scenarios', never the production constants.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createDirector, type Phone, type Speaker } from "../src/audio/director.ts";
import { auditAudio, type AudioRow } from "../src/audio/manifest.ts";
import { createHeard, leagueSound } from "../src/audio/results.ts";
import { loopSound, walkSound } from "../src/audio/walk.ts";
import { foregroundWalk, idleWalk } from "../src/adventure/foregroundWalk.ts";
import type { SoundId } from "../src/audio/catalog.ts";

export type Line = { t: number; what: "begin" | "fade" | "end" | "play" | "hush"; id: string; at?: number; level?: number; ms?: number };

/** A stage without a phone: seconds pass when the test says so. */
export function stage({ phone = () => "free" as Phone, ready = () => true }: { phone?: () => Phone; ready?: (id: SoundId) => boolean } = {}) {
  let now = 0;
  let timers: { at: number; run: () => void }[] = [];
  const heard: Line[] = [];
  const say = (line: Omit<Line, "t">) => void heard.push({ t: now, ...line });
  const speaker: Speaker = {
    begin: (id, { at, level, fade }) => say({ what: "begin", id, at, level, ms: fade }),
    fade: (id, level, ms) => say({ what: "fade", id, level, ms }),
    end: (id, ms) => say({ what: "end", id, ms }),
    play: (id) => {
      if (!ready(id)) return false;
      say({ what: "play", id });
      return true;
    },
    hush: (id, ms) => say({ what: "hush", id, ms }),
  };
  const director = createDirector({
    speaker, phone,
    clock: {
      now: () => now,
      after: (ms, run) => {
        const timer = { at: now + ms, run };
        timers.push(timer);
        return () => void (timers = timers.filter((entry) => entry !== timer));
      },
    },
  });
  return {
    director, heard,
    now: () => now,
    pass(seconds: number) {
      const until = now + seconds * 1000;
      for (;;) {
        const next = timers.filter(({ at }) => at <= until).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        timers = timers.filter((entry) => entry !== next);
        now = Math.max(now, next.at);
        next.run();
      }
      now = until;
    },
    lines: (what: Line["what"], id?: string) => heard.filter((line) => line.what === what && (!id || line.id === id)),
    sounds: () => heard.filter(({ what }) => what === "play").map(({ id }) => id),
    music: () => heard.filter(({ what, id }) => what === "begin" && !id.startsWith("amb-") && !id.startsWith("road-")).map(({ id }) => id),
    clear: () => void heard.splice(0),
  };
}

/** AUDIO-02: the Map track is 64 seconds long. */
function exerciseRests() {
  const { director, pass, lines, clear, now } = stage();
  director.go("map");
  pass(600);
  const starts = lines("begin", "map-snes");
  const ends = lines("end", "map-snes");
  assert.deepEqual(starts.map(({ t }) => t), [1_000, 144_000, 287_000, 430_000, 573_000], "two plays of 64 s and 15 s of rest");
  assert.deepEqual(ends.map(({ t }) => t), [129_000, 272_000, 415_000, 558_000]);
  assert.deepEqual(starts.slice(1).map(({ ms }) => ms), [4_000, 4_000, 4_000, 4_000], "each rest ends in a slow return");
  // 27 seconds into the round, the player leaves for a place of its own.
  assert.equal(now(), 600_000);
  director.go("guild");
  pass(240);
  clear();
  director.go("map");
  pass(2);
  assert.equal(lines("begin", "map-snes")[0].at, 28_000, "after four minutes it goes on where it stopped, a second after leaving");
  director.go("guild");
  pass(360);
  clear();
  director.go("map");
  pass(2);
  assert.equal(lines("begin", "map-snes")[0].at, 0, "after six it starts again");
}

/** AUDIO-08: Gold is the third league and Silver the second. */
async function exerciseLeagueResults() {
  const results = [{ id: "a", from: 3, to: 2 }, { id: "b", from: 2, to: 3 }, { id: "c", from: 2, to: 2 }, { id: "d", from: 2, to: undefined }];
  let saved: string | null = null;
  const store = { read: async () => saved, write: async (value: string) => void (saved = value) };
  const heard = createHeard(store);
  const opened: (string | null)[] = [];
  const open = async (from: ReturnType<typeof createHeard>, { id, from: played, to }: (typeof results)[number]) => {
    const sound = leagueSound(played, to);
    opened.push(sound && (await from.first(`league:${id}`)) ? sound : null);
  };
  for (const result of results) {
    await open(heard, result);
    await open(heard, result);
  }
  assert.deepEqual(opened, ["league-down", null, "league-up", null, null, null, null, null]);
  // The phone was restarted in between.
  opened.length = 0;
  const again = createHeard(store);
  for (const result of results) await open(again, result);
  assert.deepEqual(opened, [null, null, null, null]);
}

/** AUDIO-09. */
function exerciseLoops() {
  const { director, sounds, pass } = stage();
  const play = (id: SoundId | null) => {
    if (id) director.play(id);
    pass(3);
  };
  const at = 1_700_000_000_000;
  let session = foregroundWalk(idleWalk, { type: "start" });
  session = foregroundWalk(session, { type: "fix", fix: { latitude: 46.55, longitude: 15.64, accuracy: 5, timestamp: at } });
  assert.equal(session.phase, "active");
  // One loop is closed already. The second one closes now.
  play(loopSound(1, 2, at, at + 800));
  assert.deepEqual(sounds(), ["loop-closed"]);
  const step = (action: Parameters<typeof foregroundWalk>[1]) => {
    const next = foregroundWalk(session, action);
    const sound = walkSound(session, next, false);
    session = next;
    play(loopSound(2, 2, at, at + 800));
    return sound;
  };
  assert.equal(step({ type: "pause" }), "pause");
  assert.equal(step({ type: "start" }), "resume");
  assert.equal(step({ type: "fix", fix: { latitude: 46.55, longitude: 15.64, accuracy: 5, timestamp: at + 60_000 } }), null, "only the first fix of an adventure is announced");
  assert.equal(step({ type: "interrupt" }), null, "an interruption is not a pause");
  assert.equal(step({ type: "start" }), null, "and coming back from it is not the player's");
  assert.deepEqual(sounds(), ["loop-closed"], "exactly one loop sound");
  // AUDIO-06's other half: a reading that arrives a minute late, after unlocking, is silent.
  assert.equal(loopSound(2, 3, at, at + 60_000), null);
}

/** AUDIO-11. */
function exerciseTogether() {
  for (const order of [["fog-lifts", "goal-stamped", "level-up"], ["level-up", "fog-lifts", "goal-stamped"], ["goal-stamped", "level-up", "fog-lifts"]] as const) {
    const { director, sounds, pass, lines } = stage();
    director.go("map");
    pass(10);
    for (const id of order) director.play(id, id === "goal-stamped" ? "coins-collected" : undefined);
    pass(10);
    assert.deepEqual(sounds(), ["level-up"], order.join(", "));
    const [down, up] = lines("fade", "map-snes");
    assert.equal(down.level, 0.25, "the music drops to a quarter");
    assert.equal(up.level, 1, "and comes back");
    assert.ok(up.t > down.t);
  }
}

/** AUDIO-13, with the files of the app and then with what must be refused. */
function exerciseManifest() {
  const folder = new URL("../assets/audio/", import.meta.url);
  const rows = JSON.parse(readFileSync(new URL("manifest.json", folder), "utf8")) as AudioRow[];
  const files = readdirSync(folder).filter((file) => file !== "manifest.json").map((file) => {
    const bytes = readFileSync(new URL(file, folder));
    return { file, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  });
  assert.ok(files.length > 40);
  assert.deepEqual(auditAudio(files, rows), []);
  const [first, ...rest] = rows;
  const refused = (row: AudioRow) => auditAudio(files, [row, ...rest]);
  assert.match(refused({ ...first, author: "" }).join(), new RegExp(`${first.file}: no author`));
  assert.match(refused({ ...first, licence: "" }).join(), new RegExp(`${first.file}: no licence`));
  assert.match(refused({ ...first, licence: "CC BY-NC 4.0" }).join(), new RegExp(first.file));
  assert.match(refused({ ...first, sha256: "0" }).join(), new RegExp(`${first.file}: the checksum`));
  assert.match(auditAudio(files, rest).join(), new RegExp(`${first.file}: not in the manifest`));
  assert.match(auditAudio([{ ...files[0], bytes: 10_000_001 }, ...files.slice(1)], rows).join(), /more than 10000000/);
}

/** AUDIO-18. */
async function exerciseLeagueInFrontier() {
  const { director, sounds, pass, lines, clear } = stage();
  director.go("frontier");
  pass(20);
  assert.equal(lines("begin", "frontier-upright").length, 1);
  clear();
  director.play("giant-passes");
  pass(0.1);
  assert.equal(lines("end", "frontier-upright")[0].ms, 300, "the music makes room");
  pass(20);
  assert.deepEqual(sounds(), ["giant-passes"]);
  const back = lines("begin", "frontier-upright");
  assert.equal(back.length, 1);
  assert.ok(back[0].t - lines("play")[0].t > 2_000, "only when the sound has ended");
  assert.equal(back[0].ms, 4_000);
  const played = lines("play")[0].t - 1_000;
  assert.ok(Math.abs(back[0].at! - played) <= 500, "it goes on where it stopped");
  // Promoted from Silver to Gold: the shell has the league sound in it, and the words afterwards add nothing.
  const heard = createHeard({ read: async () => null, write: async () => undefined });
  const open = async (shell: boolean) => {
    const first = await heard.first("league:player:round 4");
    if (shell) director.play("giant-breaks");
    else if (first) director.play(leagueSound(2, 3)!);
  };
  clear();
  await open(true);
  pass(20);
  await open(false);
  pass(20);
  await open(false);
  pass(20);
  assert.deepEqual(sounds(), ["giant-breaks"]);
  assert.equal(lines("begin", "frontier-upright").at(-1)!.ms, 4_000);
}

/** AUDIO-22. */
function exerciseTentUnderLevelUp() {
  const { director, sounds, pass, lines } = stage();
  director.go("tent");
  pass(5);
  director.play("tent-opens");
  pass(0.2);
  director.play("wear-hat");
  assert.deepEqual(sounds(), ["tent-opens", "wear-hat"]);
  assert.equal(lines("hush", "tent-opens").length, 1, "the first one stops");
  pass(0.05);
  director.play("level-up");
  pass(0.2);
  director.play("new-hair");
  pass(5);
  assert.deepEqual(sounds(), ["tent-opens", "wear-hat", "level-up"]);
}

export const audioScenarios: Readonly<Record<string, () => void | Promise<void>>> = {
  "AUDIO-02": exerciseRests,
  "AUDIO-08": exerciseLeagueResults,
  "AUDIO-09": exerciseLoops,
  "AUDIO-11": exerciseTogether,
  "AUDIO-13": exerciseManifest,
  "AUDIO-18": exerciseLeagueInFrontier,
  "AUDIO-22": exerciseTentUnderLevelUp,
};
