// The Music and Sounds switches. Pure; no react-native.
export type Switches = { music: boolean; sounds: boolean };
export const BOTH_ON: Switches = { music: true, sounds: true };

export const writeSwitches = ({ music, sounds }: Switches) => `${music ? "music" : "-"} ${sounds ? "sounds" : "-"}`;
/** Null when nothing was saved or it can't be read. */
export function readSwitches(saved: string | null): Switches | null {
  const parts = saved?.split(" ");
  if (parts?.length !== 2 || !["music", "-"].includes(parts[0]) || !["sounds", "-"].includes(parts[1])) return null;
  return { music: parts[0] === "music", sounds: parts[1] === "sounds" };
}
/** The value on the Sound row in Settings (design/sound-and-motion A1). */
export const switchesLabel = ({ music, sounds }: Switches) => (music && sounds ? "On" : sounds ? "Sounds only" : music ? "Music only" : "Off");
