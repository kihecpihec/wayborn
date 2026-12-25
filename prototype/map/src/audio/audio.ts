// What the rest of the app calls, like `haptics`: audio.play("buy"). Nothing here can throw or delay the caller.
import { createDirector, type Clock } from "./director";
import type { Place, SoundId } from "./catalog";
import { phoneState } from "./phone";
import { createHeard } from "./results";
import { keepWalk, speaker } from "./speaker";
import { readKey, writeKey } from "./store";

const clock: Clock = {
  now: Date.now,
  after: (ms, run) => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
};
const director = createDirector({ clock, speaker, phone: phoneState });
let heard: ReturnType<typeof createHeard> | null = null;

const quietly = (run: () => void) => {
  try {
    run();
  } catch {
    // Failure is silent.
  }
};

export const audio = {
  /** A moment has happened. `then`: what follows it, such as the coins after the stamp. */
  play: (id: SoundId, then?: SoundId) => quietly(() => director.play(id, then)),
  /** A result is on screen: it sounds the first time this phone shows it. `id` null: it is only marked as heard. */
  playOnce(result: string, id: SoundId | null, then?: SoundId) {
    void heard?.first(result).then((first) => {
      if (first && id) quietly(() => director.play(id, then));
    }, () => undefined);
  },
  silence: (id: SoundId) => quietly(() => director.silence(id)),
  /** From looking for GPS until the adventure is finished or discarded. */
  adventure: (yes: boolean) => quietly(() => {
    keepWalk(yes);
    director.adventure(yes);
  }),
  boardLoads: (yes: boolean) => quietly(() => director.boardLoads(yes)),
  road: (stop: number | null) => quietly(() => director.road(stop)),
};

/** Only for AudioProvider. */
export const stage = {
  go: (place: Place | null) => quietly(() => director.go(place)),
  switches: (on: { music: boolean; sounds: boolean }) => quietly(() => director.switches(on)),
  screen: (yes: boolean) => quietly(() => director.screen(yes)),
  touched: (yes: boolean) => quietly(() => director.touched(yes)),
  reader: (yes: boolean) => quietly(() => director.reader(yes)),
  unplugged: () => quietly(() => director.unplugged()),
  /** Whose results have been heard on this phone. */
  account(id: string | null) {
    const key = id && heardKeyFor(id);
    heard = key ? createHeard({ read: () => readKey(key), write: (value) => writeKey(key, value) }) : null;
  },
};
const heardKeyFor = (accountId: string) => `wayborn.heard.${accountId.replace(/[^A-Za-z0-9._-]/g, "_")}`;
