// AUDIO beyond its scenarios: the places, the road, the phone and the order of sounds.
import assert from "node:assert/strict";
import { test } from "node:test";
import { stage } from "../acceptance/exerciseAudio.ts";
import { kitOf, placeOf } from "./audio/catalog.ts";
import type { Phone } from "./audio/director.ts";
import { audioCredits } from "./audio/manifest.ts";

test("every place has its screens, and the others keep the music", () => {
  const at = (place: string | null, ...paths: string[]) => paths.forEach((path) => assert.equal(placeOf(path), place, path));
  at("map", "/", "/goals", "/goals/daily-distance", "/goals/mastery/fog");
  at("camp", "/activity", "/activity/all", "/adventure/1");
  at("stall", "/profile/shop", "/profile/wallet");
  at("frontier", "/frontier", "/frontier/leagues");
  at("guild", "/guild", "/guild/members");
  at("tent", "/profile", "/profile/customize", "/profile/collection", "/profile/pet");
  at(null, "/profile/settings", "/profile/sound", "/profile/stats", "/inbox", "/reward", "/collected", "/standing-peek", "/frontier-visibility", "/friends", "/welcome", "/onboarding/intro");
  assert.ok(kitOf("/").length < 12 && kitOf("/profile/customize").length < 12, "a phone can only hold a few players at once");
});

test("a place starts after a second there, and passing by changes nothing", () => {
  const { director, pass, music, heard, lines } = stage();
  director.go("map");
  pass(10);
  director.go("guild");
  pass(0.5);
  director.go("map");
  pass(5);
  assert.deepEqual(music(), ["map-snes"]);
  assert.equal(lines("end").length, 0);
  director.go("guild");
  pass(3);
  director.go(null);
  pass(3);
  assert.deepEqual(music(), ["map-snes", "guild-hometown"], "Settings keeps it");
  const [out] = lines("end");
  const change = heard.filter(({ id }) => id === "guild-hometown")[0];
  assert.deepEqual([out.ms, change.ms, out.t], [700, 700, change.t]);
});

test("an adventure is without music in every place, and the place on screen has its own again afterwards", () => {
  const { director, pass, music, lines, clear, sounds } = stage();
  director.go("map");
  pass(10);
  clear();
  director.adventure(true);
  director.play("start");
  for (const place of ["camp", "frontier", "guild", "tent", "stall", "map"] as const) {
    pass(5);
    director.go(place);
  }
  pass(60);
  assert.deepEqual(music(), []);
  assert.equal(lines("end")[0].ms, 1_600);
  assert.deepEqual(sounds(), ["start"], "sounds still play");
  director.adventure(false);
  director.go("camp");
  pass(3);
  assert.equal(music().at(-1), "camp-hush");
  assert.equal(lines("begin", "amb-campfire").length, 1);
  assert.deepEqual(music(), ["camp-hush"], "the Map track doesn't start for the moment before the result");
  director.adventure(true);
  pass(5);
  director.adventure(false);
  pass(2);
  assert.deepEqual(music(), ["camp-hush", "camp-hush"], "whoever stays has the place's music again");
});

test("the campfire crackles through the rest", () => {
  const { director, pass, lines } = stage();
  director.go("camp");
  pass(290);
  assert.equal(lines("end", "camp-hush").length, 1);
  assert.equal(lines("begin", "camp-hush").length, 2);
  assert.equal(lines("begin", "amb-campfire").length, 1);
  assert.equal(lines("end", "amb-campfire").length, 0);
  director.go("map");
  pass(3);
  assert.equal(lines("end", "amb-campfire").length, 1);
});

test("Frontier: the giant first, then the music", () => {
  const { director, pass, lines, music, clear, sounds } = stage();
  director.go("map");
  pass(20);
  clear();
  director.boardLoads(true);
  director.go("frontier");
  pass(0.6);
  // The board is there before the second is over: the Map's music makes room at once.
  director.play("giant-wakes");
  director.boardLoads(false);
  assert.equal(lines("end", "map-snes")[0].ms, 300);
  pass(2.5);
  assert.deepEqual(music(), [], "nothing over his stone");
  pass(10);
  assert.deepEqual(music(), ["frontier-upright"]);
  assert.equal(lines("begin", "frontier-upright")[0].ms, 4_000);
  assert.deepEqual(sounds(), ["giant-wakes"]);
});

test("Frontier: a board that has nothing to say, or doesn't come, still gets music", () => {
  const quick = stage();
  quick.director.boardLoads(true);
  quick.director.go("frontier");
  quick.pass(1.5);
  quick.director.boardLoads(false);
  quick.pass(0.3);
  assert.deepEqual(quick.music(), ["frontier-upright"]);
  assert.equal(quick.lines("begin")[0].ms, 700);
  const slow = stage();
  slow.director.boardLoads(true);
  slow.director.go("frontier");
  slow.pass(3.9);
  assert.deepEqual(slow.music(), []);
  slow.pass(0.2);
  assert.deepEqual(slow.music(), ["frontier-upright"], "three seconds after arriving");
  slow.director.play("giant-wakes");
  slow.pass(10);
  assert.equal(slow.lines("begin").at(-1)!.ms, 4_000);
});

test("the giant goes silent when the player leaves, and is skipped when he isn't ready", () => {
  const { director, pass, lines, music } = stage();
  director.go("frontier");
  pass(5);
  director.play("giant-breaks");
  pass(1);
  director.go("map");
  assert.deepEqual(lines("hush").map(({ id, ms }) => [id, ms]), [["giant-breaks", 300]]);
  pass(3);
  assert.equal(music().at(-1), "map-snes");
  const late = stage({ ready: () => false });
  late.director.go("frontier");
  late.director.play("giant-wakes");
  late.pass(3);
  assert.deepEqual(late.sounds(), []);
  assert.deepEqual(late.music(), ["frontier-upright"]);
});

test("onboarding: night turns into morning, and the Map track carries on into the Map", () => {
  const { director, pass, lines, music } = stage();
  director.road(0);
  pass(30);
  assert.deepEqual(lines("begin").map(({ id }) => id), ["road-night"]);
  const night: number[] = [];
  const morning: number[] = [];
  for (const stop of [1, 2, 3, 4, 5]) {
    director.road(stop);
    pass(5);
    const last = (id: string) => lines("fade", id).concat(lines("begin", id)).sort((a, b) => a.t - b.t).at(-1)?.level;
    night.push(stop === 5 ? 0 : last("road-night")!);
    morning.push(last("road-morning")!);
  }
  assert.deepEqual(night, [0.85, 0.6, 0.32, 0.12, 0]);
  assert.deepEqual(morning, [0.05, 0.25, 0.55, 0.85, 1]);
  assert.equal(lines("end", "road-night").length, 1);
  assert.equal(lines("fade")[0].ms, 1_400);
  assert.deepEqual(music(), ["map-snes"]);
  assert.equal(lines("begin", "map-snes")[0].ms, 4_000);
  director.road(null);
  director.go("map");
  pass(5);
  assert.equal(lines("end", "road-morning").length, 1);
  assert.equal(lines("begin", "map-snes").length, 1, "it doesn't start again");
});

test("the player's own audio comes first, until the next place", () => {
  let state: Phone = "music";
  const { director, pass, music, sounds } = stage({ phone: () => state });
  director.go("map");
  pass(10);
  director.play("buy");
  assert.deepEqual([music(), sounds()], [[], ["buy"]]);
  state = "free";
  pass(60);
  assert.deepEqual(music(), [], "not in the middle of a place");
  director.go("guild");
  pass(3);
  assert.deepEqual(music(), ["guild-hometown"]);
  // They start a podcast while Wayborn is open.
  state = "music";
  pass(5);
  state = "free";
  pass(60);
  assert.deepEqual(music(), ["guild-hometown"]);
  // A single wrong answer, while one track gives way to another, stops nothing.
  const shaky = stage({ phone: () => (shaky.now() > 3_500 && shaky.now() < 5_500 ? "music" : "free") });
  shaky.director.go("map");
  shaky.pass(30);
  assert.equal(shaky.lines("end").length, 0);
});

test("a call holds the music, unplugged headphones stop it, and a locked phone is silent", () => {
  let state: Phone = "free";
  const { director, pass, lines, music, sounds, clear } = stage({ phone: () => state });
  director.go("map");
  pass(11);
  state = "call";
  pass(20);
  assert.equal(lines("end").length, 1);
  assert.equal(music().length, 1);
  state = "free";
  pass(3);
  assert.equal(music().length, 2, "it comes back after the call");
  director.unplugged();
  assert.equal(lines("end").at(-1)!.ms, 0);
  pass(300);
  assert.equal(music().length, 2);
  director.go("tent");
  pass(2);
  assert.equal(music().at(-1), "tent-friends");
  clear();
  director.play("new-hair");
  director.screen(false);
  assert.deepEqual(lines("end").concat(lines("hush")).map(({ ms }) => ms), [0, 0]);
  director.play("loop-closed");
  pass(60);
  director.screen(true);
  pass(5);
  assert.deepEqual(sounds(), ["new-hair"], "nothing missed is played later");
  assert.deepEqual(music(), ["tent-friends"]);
});

test("the two switches work at once and on their own", () => {
  const { director, pass, lines, music, sounds, clear } = stage();
  director.go("map");
  pass(5);
  director.switches({ music: false, sounds: true });
  assert.equal(lines("end").length, 1);
  director.play("buy");
  assert.deepEqual(sounds(), ["buy"]);
  pass(5);
  clear();
  director.switches({ music: true, sounds: false });
  director.play("buy");
  pass(1);
  assert.deepEqual([music(), sounds()], [["map-snes"], []]);
});

test("voices wait for the sound before them, and a screen reader has none", () => {
  const { director, pass, sounds } = stage();
  director.go("stall");
  pass(2);
  // Greeting and shutter ask in the same moment, in either order.
  director.play("voice-trader-soft");
  director.play("shutter-up");
  pass(0.2);
  assert.deepEqual(sounds(), ["shutter-up"]);
  pass(3);
  assert.deepEqual(sounds(), ["shutter-up", "voice-trader-soft"]);
  director.play("buy");
  director.play("voice-trader-soft");
  director.silence("voice-trader-soft");
  pass(3);
  assert.deepEqual(sounds().slice(2), ["buy"], "his bubble has gone");
  director.reader(true);
  director.play("voice-trader-soft");
  director.play("try-on");
  pass(3);
  assert.deepEqual(sounds().slice(3), ["try-on"]);
});

test("a stamp, then the coins", () => {
  const { director, pass, sounds } = stage();
  director.play("goal-stamped", "coins-collected");
  pass(5);
  director.play("goal-stamped");
  pass(5);
  assert.deepEqual(sounds(), ["goal-stamped", "coins-collected", "goal-stamped"]);
});

test("browsers stay silent until the first tap", () => {
  const { director, pass, music, sounds } = stage();
  director.touched(false);
  director.go("map");
  director.play("start");
  pass(10);
  assert.deepEqual([music(), sounds()], [[], []]);
  director.touched(true);
  assert.deepEqual(music(), ["map-snes"]);
});

test("each author is credited once", () => {
  assert.deepEqual(audioCredits([{ author: "A, B", licence: "CC0" }, { author: "B", licence: "CC0" }, { author: "Wayborn", licence: "Own work" }]), [{ author: "A", licence: "CC0" }, { author: "B", licence: "CC0" }]);
});

test("the footsteps stay on the road, so the first sound of the world is heard", () => {
  const { director, pass, sounds, lines } = stage();
  director.road(4);
  pass(5);
  director.road(5);
  director.play("road-steps");
  pass(0.1);
  director.road(null);
  assert.equal(lines("hush", "road-steps").length, 1);
  director.play("shutter-up");
  assert.deepEqual(sounds(), ["road-steps", "shutter-up"]);
});
