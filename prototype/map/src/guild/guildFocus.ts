// A link to the viewer's own guild opens the hall instead of a second guild screen. Members and Territory have pages of
// their own; the detail route leaves a request for the About sheet here, and the hall takes it once on focus.
export type GuildFocus = "about";

let pending: GuildFocus | null = null;

export function requestGuildFocus(focus: GuildFocus) {
  pending = focus;
}

export function takeGuildFocus(): GuildFocus | null {
  const focus = pending;
  pending = null;
  return focus;
}
