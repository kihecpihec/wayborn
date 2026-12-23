import { DatabaseSync } from 'node:sqlite';
import type { Page } from '@playwright/test';

/**
 * Gives the web build a real SQLite database (in Node, per page) through the WalkDatabase seam, so that the sync worker
 * pulls revealed cells and territory exactly as on a phone. The data is never injected into the map: it arrives from the
 * backend through the app's own sync, storage and renderer. Returns the phone's database, for a test that needs an
 * adventure recorded earlier on it.
 */
export async function bridgeWalkDatabase(page: Page) {
  const sqlite = new DatabaseSync(':memory:');
  await page.exposeFunction('__wbSql', (op: 'exec' | 'run' | 'all' | 'reset', sql: string, values: (string | number)[]) => {
    // A page that is navigated away mid-transaction leaves it open, as a killed app would; the next page starts clean.
    if (op === 'reset') { try { sqlite.exec('ROLLBACK'); } catch { /* none open */ } return null; }
    if (op === 'exec') { sqlite.exec(sql); return null; }
    const statement = sqlite.prepare(sql);
    if (op === 'run') return { changes: Number(statement.run(...values).changes) };
    return statement.all(...values).map((row) => ({ ...row }));
  });
  await page.addInitScript(() => {
    const call = (window as unknown as { __wbSql: (op: string, sql: string, values: unknown[]) => Promise<unknown> }).__wbSql;
    void call('reset', '', []);
    (globalThis as Record<string, unknown>).__waybornWalkDatabase = {
      exec: (sql: string) => call('exec', sql, []),
      run: (sql: string, ...values: unknown[]) => call('run', sql, values),
      all: (sql: string, ...values: unknown[]) => call('all', sql, values),
    };
  });
  return sqlite;
}
