// Regression guard: a native fitToContents form sheet gives a flex:1 child zero height, which
// showed an empty item sheet on iPhone. Native sheets must size from content or an explicit height.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("full-height detail screens support native swipe-back and never use fitToContents", () => {
  const frame = read("./economy/SheetFrame.tsx");
  assert.match(frame, /fill:\s*\{\s*flex:\s*1/);
  assert.doesNotMatch(frame, /windowHeight|useWindowDimensions/);
  const layout = read("./app/(app)/_layout.tsx");
  // design/journeys 29, 47, 48, M12: the adventure result fills the screen, with its own close button.
  assert.ok(layout.includes('name="adventure/[id]" options={fullScreenOptions}'));
  assert.match(layout, /presentation: "card", gestureEnabled: true, contentStyle: \{ backgroundColor: color\.background \}/);
  // design/journeys 26, P07 to P09: the item screen is a full screen too, with Close at the bottom.
  assert.ok(layout.includes('name="item/[id]" options={fullScreenOptions}'));
  assert.ok(layout.includes('name="report-player" options={fullScreenOptions}'));
  assert.doesNotMatch(read("./social/useSafety.tsx"), /<Modal/);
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

test("Profile shows no permanent saved-look badge; Customize badges only previews and a fresh save", () => {
  assert.doesNotMatch(read("./profile/ProfileScreen.tsx"), /Equipped · Saved/);
  const customize = read("./economy/CustomizeScreen.tsx");
  assert.doesNotMatch(customize, /Equipped · Saved/);
  // design/simplicity 21, 22, 25: no badge on the scene for a preview. An unsaved choice marks its section,
  // and the backdrop name says "Preview".
  assert.match(customize, /marked: itemsChanged/);
  assert.match(read("./economy/BackdropSection.tsx"), /"Preview"/);
  assert.match(customize, /justSaved \? <Capsule tone="success" label="Saved"/);
});
