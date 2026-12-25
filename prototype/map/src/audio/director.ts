// Decides what is heard and when (AUDIO, docs/specifications/audio.md). Pure: the clock, the timers, the phone and the
// speaker are given to it, so every rule can be tested without a phone. It never throws into the action that called it.
import { HOME, MORNING, MUSIC, ROAD, isBig, isGiant, isReward, isTent, isVoice, lengthOf, rankOf, type LoopId, type Place, type SoundId, type TrackId } from "./catalog.ts";

/** Trial values of the spec, in ms. */
export const TIMES = {
  plays: 2, rest: 15_000, returns: 4_000, stay: 1_000, change: 700, remembers: 5 * 60_000,
  adventure: 1_600, frontierOut: 300, frontierWaits: 3_000, settles: 250, road: 1_400, leaves: 300,
  together: 60, voice: 80, cut: 60, asks: 2_000,
} as const;
const DUCK = 0.25;

export type Speaker = {
  /** Starts a track `at` ms into its two plays, or a loop, and fades it in. */
  begin: (id: TrackId | LoopId, options: { at: number; plays: number | "endless"; level: number; fade: number }) => void;
  fade: (id: TrackId | LoopId, level: number, ms: number) => void;
  end: (id: TrackId | LoopId, ms: number) => void;
  /** False when the sound can't start now; `now`: it is worthless a moment later. */
  play: (id: SoundId, now: boolean) => boolean;
  hush: (id: SoundId, ms: number) => void;
};
export type Phone = "free" | "music" | "call";
export type Clock = { now: () => number; after: (ms: number, run: () => void) => () => void };

type Song = { place: Place; from: number; since: number; resting: boolean; stop: () => void };
type Sound = { id: SoundId; rank: number; then?: SoundId; stop: () => void };

export function createDirector({ clock, speaker, phone }: { clock: Clock; speaker: Speaker; phone: () => Phone }) {
  const { now, after } = clock;
  const on = { music: true, sounds: true, screen: true, touched: true, reader: false, adventure: false };
  let here: Place | null = null;
  let going: { place: Place; stop: () => void } | null = null;
  let road: number | null = null;
  let song: Song | null = null;
  const left = new Map<Place, { at: number; when: number }>();
  /** The player's own audio plays, or the headphones came off: quiet until the next place. */
  let waiting = false;
  let call = false;
  /** A Frontier board is still loading. */
  let loading = false;
  let patience: (() => void) | null = null;
  /** A sound in Frontier has just ended, so the music comes back slowly. */
  let slowly = false;
  let sound: Sound | null = null;
  let voice: { id: SoundId; stop: (() => void) | null } | null = null;
  let arriving: { id: SoundId; then?: SoundId; stop: () => void } | null = null;
  let undip: (() => void) | null = null;
  let asking: (() => void) | null = null;
  const loops = new Map<LoopId, number>();

  const audible = () => on.music && on.screen && on.touched && !on.adventure && !waiting && !call;
  const inFrontier = () => (going?.place ?? here) === "frontier";
  const held = () => inFrontier() && (!!sound || !!patience);

  // Music ------------------------------------------------------------------------------------------------------------
  const twice = (place: Place) => lengthOf(MUSIC[place]) * TIMES.plays;
  function quiet(ms: number) {
    if (!song) return;
    const { place, from, since, resting, stop } = song;
    stop();
    song = null;
    // A rest is nothing to go back to: the track starts again.
    if (resting) return void left.delete(place);
    left.set(place, { at: from + now() - since, when: now() });
    speaker.end(MUSIC[place], ms);
  }
  function sing(place: Place, at: number, fade: number) {
    speaker.begin(MUSIC[place], { at, plays: TIMES.plays, level: 1, fade });
    const over = () => {
      speaker.end(MUSIC[place], 0);
      song = { place, from: 0, since: now(), resting: true, stop: after(TIMES.rest, () => {
        song = null;
        left.delete(place);
        update(TIMES.returns);
      }) };
    };
    song = { place, from: at, since: now(), resting: false, stop: after(Math.max(0, twice(place) - at), over) };
  }
  /** Makes what is heard match where the player is. */
  function update(fade: number = TIMES.change) {
    if (song && (!audible() || song.place !== here)) quiet(fade);
    // On the way to another place nothing new starts.
    if (audible() && here && !going && !song && !held()) {
      const state = phone();
      if (state === "music") waiting = true;
      else if (state === "call") call = true;
      else {
        const before = left.get(here);
        const at = before && now() - before.when <= TIMES.remembers && before.at < twice(here) ? before.at : 0;
        sing(here, at, slowly ? TIMES.returns : fade);
        slowly = false;
      }
    }
    surround(fade);
    watch();
  }
  /** Night, morning and the campfire. */
  function surround(fade: number) {
    const wanted = new Map<LoopId, number>();
    if (audible() && road !== null && phoneIsFree()) {
      const [night, morning] = ROAD[Math.min(road, MORNING)];
      wanted.set("road-night", night).set("road-morning", morning);
    } else if (audible() && here === "camp" && song) wanted.set("amb-campfire", 1);
    for (const id of ["road-night", "road-morning", "amb-campfire"] as const) {
      const level = wanted.get(id) ?? 0;
      const plays = loops.get(id);
      if (level === plays || (!level && plays === undefined)) continue;
      if (!level) {
        loops.delete(id);
        speaker.end(id, fade);
        continue;
      }
      loops.set(id, level);
      if (plays === undefined) speaker.begin(id, { at: 0, plays: "endless", level, fade });
      else speaker.fade(id, level, fade);
    }
  }
  function phoneIsFree() {
    if (loops.size || song) return true;
    const state = phone();
    if (state === "music") waiting = true;
    if (state === "call") call = true;
    return state === "free";
  }
  /** While music plays, or a call holds it, the phone is asked what else it is playing. */
  let doubted = false;
  function watch() {
    const needed = on.music && on.screen && !on.adventure && (call || !!song || loops.size > 0);
    if (!needed) {
      asking?.();
      asking = null;
      doubted = false;
      return;
    }
    asking ??= after(TIMES.asks, () => {
      asking = null;
      const state = phone();
      const music = state === "music";
      if (state === "call") call = true;
      else {
        call = false;
        // Asked twice, because our own track may just be starting or ending.
        if (music && doubted) waiting = true;
      }
      doubted = music && !doubted;
      update(TIMES.frontierOut);
    });
  }

  // Sounds -----------------------------------------------------------------------------------------------------------
  function stopSound(ms: number) {
    if (!sound) return;
    const { id, stop } = sound;
    stop();
    sound = null;
    speaker.hush(id, ms);
  }
  function start(id: SoundId, then?: SoundId): boolean {
    const before = !!sound;
    stopSound(TIMES.cut);
    if (!speaker.play(id, isGiant(id))) {
      if (before) update(TIMES.returns);
      return false;
    }
    const length = lengthOf(id);
    sound = { id, rank: rankOf(id), then, stop: after(length, ended) };
    if (inFrontier()) {
      // The music comes after the sound.
      slowly = true;
      quiet(TIMES.frontierOut);
    } else if (isBig(id) && song && !song.resting) {
      const track = MUSIC[song.place];
      undip?.();
      speaker.fade(track, DUCK, 120);
      undip = after(length * 0.75, () => {
        undip = null;
        if (song && !song.resting && MUSIC[song.place] === track) speaker.fade(track, 1, 1_000);
      });
    }
    return true;
  }
  function ended() {
    const next = sound?.then;
    sound = null;
    if (next && start(next)) return;
    if (voice && !voice.stop) speak();
    if (!sound) update(TIMES.returns);
  }
  function speak() {
    const id = voice?.id;
    voice = null;
    if (id && on.sounds && on.screen && !on.reader) start(id);
  }
  const drops = (id: SoundId) => {
    if (!sound) return false;
    const rank = rankOf(id);
    return !(rank > sound.rank || (isTent(id) && isTent(sound.id)));
  };
  function play(id: SoundId, then?: SoundId): void {
    if (!on.sounds || !on.screen || !on.touched) return;
    if (isVoice(id)) {
      if (on.reader) return;
      voice?.stop?.();
      // A sound of the same moment goes first; then the voice waits for it.
      const next: typeof voice = { id, stop: null };
      next.stop = after(TIMES.voice, () => {
        next.stop = null;
        if (voice === next && !sound && !arriving) speak();
      });
      voice = next;
      return;
    }
    if (arriving && !isReward(id)) return;
    if (drops(id)) return;
    if (isReward(id) && !isGiant(id)) {
      // Rewards often arrive together: the highest is heard, the others are dropped.
      if (arriving) {
        if (rankOf(id) > rankOf(arriving.id)) Object.assign(arriving, { id, then });
        return;
      }
      const first = { id, then, stop: () => {} };
      first.stop = after(TIMES.together, () => {
        arriving = null;
        if (!drops(first.id)) start(first.id, first.then);
      });
      arriving = first;
      return;
    }
    arriving?.stop();
    arriving = null;
    start(id, then);
  }

  return {
    play,
    /** Its picture has gone, so the sound goes too. */
    silence(id: SoundId, ms: number = TIMES.leaves) {
      if (voice?.id === id) {
        voice.stop?.();
        voice = null;
      }
      if (sound?.id !== id) return;
      stopSound(ms);
      update(TIMES.returns);
    },
    switches(next: { music: boolean; sounds: boolean }) {
      Object.assign(on, next);
      if (!on.sounds) {
        voice = null;
        stopSound(TIMES.cut);
      }
      update(TIMES.frontierOut);
    },
    /** `place` null: a screen that keeps the music it was opened with. */
    go(place: Place | null) {
      if (place === null) return;
      const home = sound && HOME[sound.id];
      if (home && home !== place) stopSound(TIMES.leaves);
      if (voice && HOME[voice.id] && HOME[voice.id] !== place) voice = null;
      if (place === (going?.place ?? here)) return;
      going?.stop();
      going = null;
      if (place === here) return update(slowly ? TIMES.returns : TIMES.change);
      const arrive = () => {
        going = null;
        here = place;
        waiting = false;
        slowly = place === "frontier" && !!sound;
        patience?.();
        patience = null;
        if (place === "frontier") patience = after(loading ? TIMES.frontierWaits : TIMES.settles, settled);
        update(TIMES.change);
      };
      going = { place, stop: after(TIMES.stay, arrive) };
      if (place === "frontier" && sound) quiet(TIMES.frontierOut);
    },
    /** A board of Frontier is being read, so its giant may still have something to say. */
    boardLoads(yes: boolean) {
      if (loading === yes) return;
      loading = yes;
      if (!yes && patience) {
        patience();
        patience = after(TIMES.settles, settled);
      }
    },
    /** 0: the gate and the sign-in screens, 1 to 5: the steps, null: the road is behind the player. */
    road(stop: number | null) {
      if (stop === road) return;
      const first = road === null;
      road = stop;
      // Through the gate into the world: the footsteps stay on the road.
      if (stop === null && sound?.id === "road-steps") stopSound(TIMES.leaves);
      if (stop === MORNING) {
        going?.stop();
        going = null;
        here = "map";
        waiting = false;
        slowly = true;
      } else if (stop !== null) {
        going?.stop();
        going = null;
        here = null;
      }
      update(first && stop === 0 ? 1_500 : TIMES.road);
    },
    /** From looking for GPS until it is finished or discarded. */
    adventure(yes: boolean) {
      if (on.adventure === yes) return;
      on.adventure = yes;
      // The result opens right after a walk, so the place it ended in has its music only if the player stays.
      if (!yes && here && !going) {
        const settles = () => {
          going = null;
          update(TIMES.change);
        };
        going = { place: here, stop: after(TIMES.stay, settles) };
      }
      update(yes ? TIMES.adventure : TIMES.change);
    },
    /** The app is on screen. What was missed is not played later. */
    screen(yes: boolean) {
      if (on.screen === yes) return;
      on.screen = yes;
      if (!yes) {
        voice?.stop?.();
        voice = null;
        arriving?.stop();
        arriving = null;
        stopSound(0);
      }
      update(yes ? TIMES.change : 0);
    },
    /** Browsers allow sound only after the first tap. */
    touched(yes: boolean) {
      on.touched = yes;
      update();
    },
    reader(yes: boolean) {
      on.reader = yes;
      if (!yes) return;
      voice = null;
      if (sound && isVoice(sound.id)) stopSound(TIMES.cut);
    },
    /** The headphones came off: the music never goes on from the speaker by itself. */
    unplugged() {
      waiting = true;
      update(0);
    },
  };
  function settled() {
    patience = null;
    update(TIMES.change);
  }
}
export type Director = ReturnType<typeof createDirector>;
