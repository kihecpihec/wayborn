import assert from "node:assert/strict";
import test from "node:test";
import {
  adventureBanner,
  formatActiveTime,
  formatDistance,
} from "./navigation/adventureBannerModel.ts";
import {
  iosMajorVersion,
  primaryTabs,
  supportsTabBarAccessory,
  tabMaterialSymbol,
  tabSymbol,
  usesLiquidGlass,
} from "./navigation/tabs.ts";

const session = (
  phase: Parameters<typeof adventureBanner>[0]["phase"],
  extra: Partial<Parameters<typeof adventureBanner>[0]> = {},
) => adventureBanner({ phase, elapsed: 1122, meters: 2314, hasFix: true, ...extra });

test("the banner shows status, distance and active time as drawn in design/journeys 58", () => {
  assert.deepEqual(session("active"), {
    state: "recording",
    title: "Recording · Walk",
    detail: "2.31 km · 18:42",
  });
  assert.deepEqual(session("paused"), {
    state: "paused",
    title: "Paused · Walk",
    detail: "2.31 km · 18:42",
  });
});

test("the banner appears for every adventure the player can return to, and only then", () => {
  // GPS search: permission is not a fix, so no time or distance yet (M2-11).
  assert.deepEqual(session("waiting", { elapsed: 0, meters: 0, hasFix: false }), {
    state: "paused",
    icon: "gpsAcquiring",
    title: "Waiting for GPS · Walk",
    detail: "Not recording yet",
  });
  // Interrupted with recorded ground awaits Resume or Finish on the Map.
  assert.deepEqual(session("interrupted"), {
    state: "attention",
    title: "Interrupted · Walk",
    detail: "2.31 km · 18:42",
  });
  // A search that failed before any fix leaves nothing to return to.
  assert.equal(session("interrupted", { hasFix: false }), null);
  assert.equal(session("idle"), null);
  assert.equal(session("finished"), null);
});

test("active time and distance formats", () => {
  assert.equal(formatActiveTime(0), "0:00");
  assert.equal(formatActiveTime(59.9), "0:59");
  assert.equal(formatActiveTime(1122), "18:42");
  assert.equal(formatActiveTime(3725), "1:02:05");
  assert.equal(formatActiveTime(Number.NaN), "0:00");
  assert.equal(formatDistance(0), "0.00 km");
  assert.equal(formatDistance(11), "0.01 km");
  assert.equal(formatDistance(960), "0.96 km");
  assert.equal(formatDistance(2314), "2.31 km");
  assert.equal(formatDistance(-5), "0.00 km");
});

test("five primary tabs in the designed order", () => {
  assert.deepEqual(
    primaryTabs.map((t) => [t.name, t.title]),
    [
      ["index", "Map"],
      ["activity", "Activity"],
      ["frontier", "Frontier"],
      ["guild", "Guild"],
      ["profile", "Profile"],
    ],
  );
});

test("the tab bar accessory and Liquid Glass are used only on iOS 26 and later", () => {
  assert.equal(iosMajorVersion("ios", "26.1"), 26);
  assert.equal(iosMajorVersion("ios", "18.6.2"), 18);
  assert.equal(iosMajorVersion("android", 35), null);
  assert.equal(iosMajorVersion("web", ""), null);
  assert.equal(supportsTabBarAccessory(26), true);
  assert.equal(supportsTabBarAccessory(27), true);
  assert.equal(supportsTabBarAccessory(18), false);
  assert.equal(supportsTabBarAccessory(null), false);
});

test("tab symbols have fallbacks where the SF Symbol is newer than the OS", () => {
  // shoeprints.fill needs iOS 17; Expo SDK 58 supports iOS 16.4.
  assert.equal(tabSymbol("walk", 16), "figure.walk");
  assert.equal(tabSymbol("walk", 17), "shoeprints.fill");
  assert.equal(tabSymbol("shield", 26), "shield");
  // Frontier: SF Symbols has the mountain from iOS 16.
  assert.equal(tabSymbol("mountain", 16), "mountain.2");
  assert.equal(tabMaterialSymbol("walk"), "footprint");
  assert.equal(tabMaterialSymbol("person"), "person");
});

test("tab colours adapt to Liquid Glass only where iOS draws it", () => {
  assert.equal(usesLiquidGlass(26), true);
  assert.equal(usesLiquidGlass(27), true);
  // iOS 18 keeps the navy UITabBar; Android (null) keeps the Material bar.
  assert.equal(usesLiquidGlass(18), false);
  assert.equal(usesLiquidGlass(null), false);
});
