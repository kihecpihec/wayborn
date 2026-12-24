// Where the onboarding's scene ends and what fits on its signs (design/places onboarding 01, 15, 21, 22). Pure.

/** The scene's height in the 390 pt frame. */
export const SCENE = 480;

/**
 * How much of the scene is in view: all of it when the step fits under it, less on a small phone, with large text or with
 * the keyboard up. It never gets shorter than `least`; from there on the page scrolls.
 */
export function sceneEnd({ view, body, most, least }: { view: number; body: number; most: number; least: number }) {
  return Math.round(Math.max(Math.min(most, least), Math.min(most, view - body)));
}

/**
 * The same for a screen with a title in the scene: the title never runs over the player's face. Either there is room for the
 * player under it (`clear`) or, while typing, only the road shows (`road`).
 */
export function titledEnd({ typing, clear, road, ...room }: { view: number; body: number; most: number; typing: boolean; clear: number; road: number }) {
  if (!typing) return sceneEnd({ ...room, least: clear });
  const end = sceneEnd({ ...room, least: road });
  return end < clear ? Math.round(road) : end;
}

/** A name stays on one line for as long as it can be read; a long town goes over two. */
export function signSize(text: string, size: number, width: number) {
  const letters = Math.max(1, text.trim().length);
  const one = Math.min(size, width / (letters * 0.6));
  if (one >= 14 || !text.trim().includes(" ")) return { size: one, lines: 1 };
  const longest = Math.max(...text.trim().split(/\s+/).map((word) => word.length), Math.ceil(letters / 2) + 2);
  return { size: Math.min(16, width / (longest * 0.6)), lines: 2 };
}
