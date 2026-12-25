// The speaker on a phone and in a browser: expo-audio behind the director's five commands. It is loaded when something is
// first heard, a second after the first screen, and any failure is silence.
import { FILES } from "./files";
import { kitOf, lengthOf, type LoopId, type SoundId, type TrackId } from "./catalog";
import type { Speaker } from "./director";
import type { AudioPlayer } from "expo-audio";

type Library = typeof import("expo-audio");
let library: Library | null | undefined;
/** Null on a build without the native part. */
function audio(): Library | null {
  if (library !== undefined) return library;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded on first use, and absent from older builds
    library = require("expo-audio") as Library;
    // Quiet with the silent switch, never in the background, and beside the player's own music instead of over it.
    void library.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers", shouldPlayInBackground: false, allowsRecording: false, shouldRouteThroughEarpiece: false }).catch(() => undefined);
  } catch {
    library = null;
  }
  return library;
}
const attempt = (run: () => void) => {
  try {
    run();
  } catch {
    // Audio never stands in the way of what the player is doing.
  }
};
function open(id: TrackId | LoopId | SoundId): AudioPlayer | null {
  try {
    return audio()?.createAudioPlayer(FILES[id], { updateInterval: 1000 }) ?? null;
  } catch {
    return null;
  }
}
function close(player: AudioPlayer) {
  attempt(() => player.pause());
  attempt(() => player.remove());
  // On Android `remove` only forgets the player; without this it keeps its decoder until the next garbage collection.
  attempt(() => player.release());
}

const STEP = 50;
type Voice = { player: AudioPlayer; level: number; ramp?: ReturnType<typeof setInterval>; last?: ReturnType<typeof setTimeout> };
const running = new Map<TrackId | LoopId, Voice>();
/** Players on their way out still make sound; the phone counts them too. */
let leaving = 0;

function ramp(voice: Voice, to: number, ms: number, done?: () => void) {
  clearInterval(voice.ramp);
  const from = voice.level;
  const began = Date.now();
  const set = (level: number) => {
    voice.level = level;
    attempt(() => void (voice.player.volume = level));
  };
  if (ms <= 0) {
    set(to);
    return done?.();
  }
  voice.ramp = setInterval(() => {
    const share = Math.min(1, (Date.now() - began) / ms);
    set(from + (to - from) * share);
    if (share < 1) return;
    clearInterval(voice.ramp);
    done?.();
  }, STEP);
}
/** Runs once the file can be moved in; a file that never loads stays silent. */
function whenLoaded(player: AudioPlayer, run: () => void) {
  if (player.isLoaded) return run();
  const listener = player.addListener("playbackStatusUpdate", (status) => {
    if (!status.isLoaded) return;
    listener.remove();
    run();
  });
}

const kit = new Map<SoundId, AudioPlayer>();
let wanted: readonly SoundId[] = [];
let sounding: { id: SoundId; player: AudioPlayer; tidy: ReturnType<typeof setTimeout> } | null = null;
const spare = (id: SoundId, player: AudioPlayer) => {
  if (wanted.includes(id) && kit.get(id) === player) return;
  if (kit.get(id) === player) kit.delete(id);
  close(player);
};

export const speaker: Speaker = {
  begin(id, { at, plays, level, fade }) {
    const old = running.get(id);
    if (old) stop(id, old, 0);
    const player = open(id);
    if (!player) return;
    const voice: Voice = { player, level: 0 };
    running.set(id, voice);
    attempt(() => {
      player.volume = 0;
      const length = lengthOf(id);
      const start = plays === "endless" ? 0 : at % length;
      // The second play ends by itself, so nothing of a third one is ever heard.
      player.loop = plays === "endless" || at < length;
      if (plays !== "endless" && at < length) voice.last = setTimeout(() => attempt(() => void (player.loop = false)), length - at + length * 0.2);
      const go = () => {
        if (running.get(id) !== voice) return;
        attempt(() => player.play());
        ramp(voice, level, fade);
      };
      if (!start) return go();
      whenLoaded(player, () => void player.seekTo(start / 1000).then(go, go));
    });
  },
  fade(id, level, ms) {
    const voice = running.get(id);
    if (voice) ramp(voice, level, ms);
  },
  end(id, ms) {
    const voice = running.get(id);
    if (voice) stop(id, voice, ms);
  },
  play(id, now) {
    const player = kit.get(id) ?? open(id);
    if (!player) return false;
    if (now && !player.isLoaded) {
      if (!wanted.includes(id)) close(player);
      return false;
    }
    attempt(() => {
      player.volume = 1;
      const go = () => attempt(() => player.play());
      if (player.currentTime > 0) void player.seekTo(0).then(go, go);
      else go();
    });
    if (sounding) clearTimeout(sounding.tidy);
    sounding = { id, player, tidy: setTimeout(() => {
      sounding = null;
      spare(id, player);
    }, lengthOf(id) + 1_000) };
    return true;
  },
  hush(id, ms) {
    if (sounding?.id !== id) return;
    const { player, tidy } = sounding;
    clearTimeout(tidy);
    sounding = null;
    leaving += 1;
    ramp({ player, level: 1 }, 0, ms, () => {
      leaving -= 1;
      attempt(() => player.pause());
      spare(id, player);
    });
  },
};
function stop(id: TrackId | LoopId, voice: Voice, ms: number) {
  running.delete(id);
  clearTimeout(voice.last);
  leaving += 1;
  ramp(voice, 0, ms, () => {
    leaving -= 1;
    close(voice.player);
  });
}

let outside = false;
/** While an adventure is under way its own sounds stay loaded on every screen. */
export const keepWalk = (yes: boolean) => void (outside = yes);

/** How many players of ours the phone may be hearing. */
export const playersNow = () => running.size + leaving + (sounding ? 1 : 0);

/** Loads what the screen may need next and lets go of the rest. An adventure keeps its own sounds ready everywhere. */
export function prepare(path: string, sounds: boolean) {
  wanted = !sounds ? [] : [...new Set([...kitOf(path), ...(outside ? kitOf("/") : [])])];
  for (const [id, player] of kit) if (!wanted.includes(id) && sounding?.player !== player) spare(id, player);
  for (const id of wanted) {
    if (kit.has(id)) continue;
    const player = open(id);
    if (player) kit.set(id, player);
  }
}
