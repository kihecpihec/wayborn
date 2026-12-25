import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildConfig, resolveVariant } from "../app.config.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const base = JSON.parse(read("app.json")).expo;
const eas = JSON.parse(read("eas.json"));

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

test("no secret material is committed in distribution config", () => {
  const all = [read("eas.json"), read("app.config.ts"), read("../../scripts/beta_distribute.py")].join("\n");
  assert.doesNotMatch(all, /sb_secret_|service_role|BEGIN [A-Z ]*PRIVATE KEY|EXPO_TOKEN\s*[:=]\s*\S{8,}/);
  assert.match(all, /sb_publishable_/); // the only committed key is the public, RLS-protected one
});

test("the iOS location purpose strings are the corrected text (D21)", () => {
  const strings = JSON.parse(read("app.json")).expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-location")[1];
  for (const key of ["locationWhenInUsePermission", "locationAlwaysAndWhenInUsePermission"]) {
    assert.match(strings[key], /records your route only during adventures you start/);
    assert.doesNotMatch(strings[key], /never used while you browse/);
  }
});

test("beta gives compatible updates a short launch window while production stays unchanged", () => {
  assert.equal(buildConfig(base, "beta").updates?.fallbackToCacheTimeout, 500);
  assert.equal(buildConfig(base, "production").updates?.fallbackToCacheTimeout, 0);
});

test("sound never asks for the microphone and never plays in the background (AUDIO-12)", () => {
  const options = base.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-audio")[1];
  assert.deepEqual(options, { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false });
});
