// Regression guard: a native fitToContents form sheet gives a flex:1 child zero height, which
// showed an empty item sheet on iPhone. Native sheets must size from content or an explicit height.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the scrolling native sheet fills a full-height modal and never a fitToContents sheet", () => {
  const frame = read("./economy/SheetFrame.tsx");
  assert.match(frame, /fill:\s*\{\s*flex:\s*1/);
  assert.doesNotMatch(frame, /windowHeight|useWindowDimensions/);
  const layout = read("./app/(app)/_layout.tsx");
  // design/journeys 29, 47, 48, M12: the adventure result fills the screen, with its own close button.
  assert.ok(layout.includes('name="adventure/[id]" options={fullScreenOptions}'));
  assert.match(layout, /presentation: "fullScreenModal", contentStyle: \{ backgroundColor: color\.background \}/);
  // design/journeys 26, P07 to P09: the item screen is a full screen too, with Close at the bottom.
  assert.ok(layout.includes('name="item/[id]" options={fullScreenOptions}'));
  // design/journeys K01, K06, K07, 39, F10: Change username, Sign out, Delete account and Ranking visibility are pushed
  // screens with a back chevron.
  for (const name of ["sign-out", "delete-account", "username", "frontier-visibility"])
    assert.ok(layout.includes(`<Stack.Screen name="${name}" />`), `${name} is a pushed screen`);
});

test("every short native form sheet fits to contents and none uses a fixed fractional detent", () => {
  const layout = read("./app/(app)/_layout.tsx");
  assert.match(layout, /sheetAllowedDetents: "fitToContents"/);
  assert.doesNotMatch(layout, /sheetAllowedDetents: \[/);
  for (const name of ["standings-agreement", "standing-peek"])
    assert.ok(layout.includes(`name="${name}" options={sheetOptions}`), `${name} uses sheetOptions`);
  // A finished goal is collected where it is (design/places goals 03, 14): no claim screen comes between.
  assert.doesNotMatch(layout, /name="claim"/);
});

test("Customize says only previews and a fresh save, and names nothing it keeps secret", () => {
  assert.doesNotMatch(read("./profile/ProfileScreen.tsx"), /Equipped · Saved/);
  const customize = read("./economy/CustomizeScreen.tsx");
  assert.doesNotMatch(customize, /Equipped · Saved/);
  // design/places/wardrobe: an unsaved choice marks its group and its category, the name says it isn't saved yet, and only
  // a save that was answered says "Saved".
  assert.match(customize, /marked=\{tabsOf\(id\)\.some/);
  assert.match(customize, /marked=\{tabChanged\(id\)\}/);
  assert.match(customize, /"Not saved yet"/);
  assert.equal(customize.match(/setToast\("Saved"\)/g)?.length, 1);
  // A season's piece keeps its name to itself, also where only a computer reads it.
  assert.match(customize, /testID=\{hidden \? `secret-/);
  assert.match(customize, /label=\{hidden \? "Not found yet"/);
});
