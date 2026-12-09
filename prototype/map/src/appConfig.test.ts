import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildConfig, resolveVariant } from "../app.config.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const base = JSON.parse(read("app.json")).expo;
const eas = JSON.parse(read("eas.json"));
const workflow = read(".eas/workflows/beta-distribution.yml");

test("beta and production are separate apps from the development client", () => {
  const apps = (["development", "beta", "production"] as const).map((v) => buildConfig(base, v));
  assert.equal(new Set(apps.map((a) => a.ios?.bundleIdentifier)).size, 3);
  assert.equal(new Set(apps.map((a) => a.android?.package)).size, 3);
  assert.equal(new Set(apps.map((a) => a.scheme)).size, 3);
  assert.equal(apps[0].ios?.bundleIdentifier, base.ios.bundleIdentifier); // development unchanged
  assert.equal(apps[1].name, "Wayborn Beta");
  assert.equal(apps[1].scheme, "wayborn-beta");
});

test("an unknown variant fails instead of silently building the wrong app", () => {
  assert.equal(resolveVariant(undefined), "development");
  assert.throws(() => resolveVariant("staging"));
});

test("runtime compatibility is the native fingerprint and updates are configured", () => {
  const beta = buildConfig(base, "beta");
  assert.deepEqual(beta.runtimeVersion, { policy: "fingerprint" });
  assert.match(String(beta.updates?.url), /^https:\/\/u\.expo\.dev\/[0-9a-f-]{36}$/);
  assert.deepEqual(beta.android?.blockedPermissions, ["android.permission.ACCESS_BACKGROUND_LOCATION"]);
});

test("beta builds use the beta channel and the hosted dev backend; production shares nothing", () => {
  for (const profile of ["beta", "beta-android"]) {
    const resolved = { ...eas.build["beta-base"], ...eas.build[profile] };
    assert.equal(resolved.channel, "beta");
    assert.equal(resolved.env.APP_VARIANT, "beta");
    assert.equal(resolved.env.EXPO_PUBLIC_SUPABASE_URL, eas.build.development.env.EXPO_PUBLIC_SUPABASE_URL);
  }
  assert.equal(eas.build["beta-android"].distribution, "internal");
  assert.equal(eas.build.beta.distribution, "store");
  assert.equal(eas.build.production.channel, "production");
  assert.equal(eas.build.production.env.APP_VARIANT, "production");
  assert.equal(eas.build.production.env.EXPO_PUBLIC_SUPABASE_URL, undefined);
  assert.notEqual(eas.build.production.environment, eas.build["beta-base"].environment);
});

test("the beta workflow repeats the build profile values exactly, or fingerprints would not match", () => {
  const env = eas.build["beta-base"].env;
  assert.equal([...workflow.matchAll(/APP_VARIANT: beta/g)].length, 3);
  for (const key of ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]) {
    assert.equal([...workflow.matchAll(new RegExp(`${key}: ${env[key]}\\n`, "g"))].length, 2, key);
  }
});

test("no secret material is committed in distribution config", () => {
  const all = [read("eas.json"), workflow, read("app.config.ts")].join("\n");
  assert.doesNotMatch(all, /sb_secret_|service_role|BEGIN [A-Z ]*PRIVATE KEY|EXPO_TOKEN\s*[:=]\s*\S{8,}/);
  assert.match(all, /sb_publishable_/); // the only committed key is the public, RLS-protected one
});
