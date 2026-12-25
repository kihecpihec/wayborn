// Splits the acceptance scenarios over CI jobs that run at the same time, each with its own backend.
// ACCEPTANCE_PART is "browser 2/5" or "backend 1/2"; without it (npm test) everything runs.
type Kind = "browser" | "backend";
type Case = { id: string; feature: string };

/** The scenarios of one part. Over all parts of both kinds every scenario appears exactly once. */
export function scenariosOfPart(part: string | undefined, cases: readonly Case[], inBrowser: ReadonlySet<string>): Set<string> {
  if (!part) return new Set(cases.map(({ id }) => id));
  const [, kind, number, of] = /^(browser|backend) (\d+)\/(\d+)$/.exec(part) ?? [];
  const index = Number(number) - 1, total = Number(of);
  // A wrong value must never look like a part with nothing to do.
  if (!kind || index < 0 || index >= total) throw new Error(`Unknown ACCEPTANCE_PART: ${part}`);
  const mine = cases.filter(({ id }) => inBrowser.has(id) === ((kind as Kind) === "browser"));
  // Browser cases take about as long as each other. Backend cases of one feature often share a suite that runs once.
  const groups = kind === "browser" ? mine.map(({ id }) => id) : [...new Set(mine.map(({ feature }) => feature))];
  return new Set(mine.filter(({ id, feature }) => groups.indexOf(kind === "browser" ? id : feature) % total === index).map(({ id }) => id));
}
