// Guild options: a link to the viewer's own guild opens the Guild tab instead of a second guild screen. The detail route
// leaves the requested view here and returns to the tab, which takes it once on focus.
export type GuildFocus = "members" | "territory" | "about";

let pending: GuildFocus | null = null;

export function requestGuildFocus(focus: GuildFocus) {
  pending = focus;
}

export function takeGuildFocus(): GuildFocus | null {
  const focus = pending;
  pending = null;
  return focus;
}
