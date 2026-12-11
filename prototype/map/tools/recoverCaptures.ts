// Operator tool: re-evaluates committed adventures with the current capture rules and applies what an
// earlier evaluator missed, through public.recover_capture (migration 202612110002). Dry run by default.
//
//   npx tsx tools/recoverCaptures.ts --linked            # report only
//   npx tsx tools/recoverCaptures.ts --linked --apply
//
// Needs the Supabase CLI logged in and the repository linked (or --local). Prints counts and shortened
// adventure ids only: never coordinates, names or account ids.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ActivityMode, Sample } from "../src/contracts/expedition.ts";
import { evaluateCapture } from "../src/rules/capture.ts";

/** Recorded with every recovery, which makes a second run a no-op. */
export const RECOVERY_REVISION = "resume-join-1";

export type Query = <Row>(sql: string) => Row[];

export function cliQuery(target: "--linked" | "--local", workdir: string): Query {
  return <Row>(sql: string) => {
    const dir = mkdtempSync(join(tmpdir(), "wayborn-recovery-"));
    try {
      const file = join(dir, "query.sql");
      writeFileSync(file, sql, { mode: 0o600 });
      const out = execFileSync(
        "npx",
        ["--yes", "supabase@2.122.1", "db", "query", target, "--workdir", workdir, "--output-format", "json", "--file", file],
        { encoding: "utf8", maxBuffer: 1 << 29, stdio: ["ignore", "pipe", "ignore"] },
      );
      const parsed = JSON.parse(out.slice(out.search(/[[{]/), Math.max(out.lastIndexOf("}"), out.lastIndexOf("]")) + 1));
      return (Array.isArray(parsed) ? parsed : parsed.rows) as Row[];
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
}

type Candidate = { user_id: string; id: string; mode: ActivityMode };
export type Recovery = {
  adventure: string;
  status: string;
  loops: number;
  addedCells?: number;
  takenCells?: number;
  xp?: number;
};

const UUID = /^[0-9a-f-]{36}$/;
const quoted = (id: string) => {
  if (!UUID.test(id)) throw new Error("Unexpected id");
  return `'${id}'`;
};

/** `user` limits the run to one account. */
export function recoverCaptures(query: Query, apply: boolean, user?: string): Recovery[] {
  // Oldest first, so the 24-hour reward rule sees them in the order they were walked.
  const candidates = query<Candidate>(
    `select user_id, id, mode from public.expeditions
     where result ? 'capture' and result -> 'capture' ->> 'status' <> 'no_display_name'
       ${user ? `and user_id = ${quoted(user)}` : ""}
     order by finished_at, id`);
  return candidates.flatMap(({ user_id, id, mode }) => {
    const samples = query<{ samples: Sample[] }>(
      `select samples from public.expedition_chunks
       where user_id = ${quoted(user_id)} and expedition_id = ${quoted(id)} order by chunk_index`,
    ).flatMap((chunk) => chunk.samples);
    if (!samples.length) return [];
    const found = evaluateCapture(mode, samples);
    if (!found.cells.length) return [];
    const capture = JSON.stringify({ ...found, claimedAt: samples[samples.length - 1][5] });
    const [{ outcome }] = query<{ outcome: Omit<Recovery, "adventure" | "loops"> }>(
      `select public.recover_capture(${quoted(user_id)}, ${quoted(id)}, '${RECOVERY_REVISION}',
         $capture$${capture}$capture$::jsonb, ${apply ? "false" : "true"}) as outcome`);
    return [{ adventure: id.slice(0, 8), loops: found.loops, ...outcome }];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const target = args.includes("--linked") ? "--linked" : args.includes("--local") ? "--local" : null;
  if (!target) throw new Error("Say --linked or --local");
  const apply = args.includes("--apply");
  const report = recoverCaptures(cliQuery(target, fileURLToPath(new URL("../../..", import.meta.url))), apply);
  console.log(apply ? "Applied:" : "Dry run, nothing written:");
  console.table(report);
}
