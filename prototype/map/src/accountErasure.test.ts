import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { openSqlite } from "../acceptance/sqliteFixture";
import {
  ACCOUNT_KEY_PREFIXES,
  accountKeys,
  clearLocalAccountData,
  confirmationMatches,
  confirmationWord,
  readErasureStatus,
} from "./settings/accountErasure.ts";
import { syncStorage } from "./storage/syncStorage.ts";
import { migrateWalkStorage, walkStorage } from "./storage/walkStorage";

async function finished(db: ReturnType<typeof openSqlite>["db"], account: string, id: string) {
  const walks = walkStorage(db, account);
  await walks.start(id, 1000);
  await walks.append(id, { sequence: 0, segment: 0, latitude: 46.05, longitude: 14.5, accuracy: 5, timestamp: 1100 });
  await walks.finish(id, 2000);
}

test("deleting an account clears its saved adventures, outbox and cached settings and leaves other accounts alone", async () => {
  const dir = mkdtempSync(join(tmpdir(), "wayborn-erasure-"));
  const { sqlite, db } = openSqlite(join(dir, "walks.sqlite"));
  try {
    await migrateWalkStorage(db);
    await finished(db, "gone", "a1");
    await finished(db, "gone", "a2");
    await finished(db, "kept", "b1");
    assert.equal((await syncStorage(db, "gone").entries()).length, 2);
    const store = new Map(accountKeys("gone").concat(accountKeys("kept")).map((key) => [key, "x"]));
    const result = await clearLocalAccountData("gone", { db, deleteKey: async (key) => void store.delete(key) });
    assert.deepEqual(result, { ok: true, failed: [] });
    // Every table that carries an account ID is empty for the deleted account and untouched for the other one.
    const tables = await db.all<{ name: string }>(
      "SELECT m.name AS name FROM sqlite_master m WHERE m.type='table' AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.name='account_id')",
    );
    assert.ok(tables.length >= 8);
    for (const { name } of tables) {
      const [gone] = await db.all<{ n: number }>(`SELECT count(*) AS n FROM "${name}" WHERE account_id = ?`, "gone");
      assert.equal(gone.n, 0, name);
    }
    assert.equal((await syncStorage(db, "kept").entries()).length, 1);
    assert.deepEqual([...store.keys()].sort(), accountKeys("kept").sort());
  } finally {
    sqlite.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a failure to remove something is reported, not hidden, and the rest is still removed", async () => {
  const result = await clearLocalAccountData("gone", {
    db: null,
    deleteKey: async (key) => {
      if (key.startsWith("wayborn.economy.")) throw new Error("locked");
    },
  });
  assert.equal(result.ok, false);
  assert.deepEqual(result.failed, ["wayborn.economy.gone"]);
});

test("every account-keyed device-store key in the sources is covered by deletion", () => {
  const found = new Set<string>();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) && !path.endsWith("accountErasure.ts")) {
        for (const match of readFileSync(path, "utf8").matchAll(/["`](wayborn\.[a-z-]+\.(?:v\d+\.)?)(?:\$\{|["`]\s*\+)/g)) found.add(match[1]);
      }
    }
  };
  walk(join(import.meta.dirname, "."));
  assert.ok(found.size >= 7, `found ${[...found]}`);
  for (const prefix of found) assert.ok((ACCOUNT_KEY_PREFIXES as readonly string[]).includes(prefix), `${prefix} is not cleared on deletion`);
});

test("the confirmation word is the username, with a fallback, and must match exactly", () => {
  assert.equal(confirmationWord("Trailkeeper"), "Trailkeeper");
  assert.equal(confirmationWord(null), "delete");
  assert.equal(confirmationWord("  "), "delete");
  assert.ok(confirmationMatches(" Trailkeeper ", "Trailkeeper"));
  assert.ok(!confirmationMatches("trailkeeper", "Trailkeeper"));
  assert.ok(!confirmationMatches("", "delete"));
});

test("only an explicit ok from the server counts as deleted", () => {
  assert.equal(readErasureStatus({ status: "ok" }), "ok");
  assert.equal(readErasureStatus({ status: "confirmation_required" }), "confirmation_required");
  assert.equal(readErasureStatus(null), "unavailable");
  assert.equal(readErasureStatus({ status: "anything" }), "unavailable");
});
