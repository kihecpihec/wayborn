// What Frontier celebrates once while the app is open. Pure; no react-native.
const seen = new Map<string, number>();
/** Whether you gained a place on this board since this phone last showed it. The new place counts as shown. */
export function climbed(board: string, place: number | null | undefined): boolean {
  if (!place) return false;
  const before = seen.get(board);
  seen.set(board, place);
  return before !== undefined && place < before;
}
/** Whether something was already shown since the app opened. */
export const shownBefore = (what: string) => seen.has(what);
/** True the first time something is shown since the app opened. */
export function firstTime(what: string): boolean {
  if (seen.has(what)) return false;
  seen.set(what, 0);
  return true;
}
