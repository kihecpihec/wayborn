// The rule for every audio file in the app (AUDIO-13): where it comes from, who made it, that we may use it, and that it is
// still the same file. Pure; the test and the build tool give it the files.
export type AudioRow = { file: string; kind: string; title: string; source: string; author: string; licence: string; changes: string; seconds: number; sha256: string };
export type AudioFile = { file: string; bytes: number; sha256: string };

const LICENCES = ["CC0", "CC BY 3.0", "CC BY 4.0", "Own work"];
export const MAX_BYTES = 10_000_000;

/** Every problem in words; empty when all is well. */
export function auditAudio(files: readonly AudioFile[], rows: readonly AudioRow[]): string[] {
  const problems: string[] = [];
  for (const { file, sha256 } of files) {
    const row = rows.find((entry) => entry.file === file);
    if (!row) {
      problems.push(`${file}: not in the manifest`);
      continue;
    }
    for (const field of ["title", "source", "author", "licence", "changes"] as const) if (!row[field]?.trim()) problems.push(`${file}: no ${field}`);
    if (row.licence && !LICENCES.includes(row.licence)) problems.push(`${file}: licence ${row.licence} is not allowed`);
    if (row.sha256 !== sha256) problems.push(`${file}: the checksum doesn’t match`);
  }
  for (const { file } of rows) if (!files.some((entry) => entry.file === file)) problems.push(`${file}: in the manifest, but there is no file`);
  const total = files.reduce((sum, { bytes }) => sum + bytes, 0);
  if (total > MAX_BYTES) problems.push(`All files together take ${total} bytes, more than ${MAX_BYTES}`);
  return problems;
}

/** The authors to credit, each once, with their licence. */
export function audioCredits(rows: readonly Pick<AudioRow, "author" | "licence">[]): { author: string; licence: string }[] {
  const found = new Map<string, string>();
  for (const { author, licence } of rows) if (licence !== "Own work") for (const name of author.split(", ")) found.set(name, licence);
  return [...found].map(([author, licence]) => ({ author, licence }));
}
