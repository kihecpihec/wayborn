// Regression guard: a native fitToContents form sheet gives a flex:1 child zero height, which
// showed an empty item sheet on iPhone. Native sheets must size from content or an explicit height.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the scrolling native sheet frame has an explicit height, not flex:1", () => {
  const frame = read("./economy/SheetFrame.tsx");
  assert.doesNotMatch(frame, /fill:\s*\{\s*flex:\s*1/);
  assert.match(frame, /height:\s*Math\.round\(windowHeight \* SCROLL_SHEET_HEIGHT\)/);
});

test("every native form sheet fits to contents and none uses a fixed fractional detent", () => {
  const layout = read("./app/(app)/_layout.tsx");
  assert.match(layout, /sheetAllowedDetents: "fitToContents"/);
  assert.doesNotMatch(layout, /sheetAllowedDetents: \[/);
  for (const name of ["adventure/[id]", "sign-out", "item/[id]", "claim"])
    assert.ok(layout.includes(`name="${name}" options={sheetOptions}`), `${name} uses sheetOptions`);
});

test("Profile shows no permanent saved-look badge; Customize badges only previews and a fresh save", () => {
  assert.doesNotMatch(read("./profile/ProfileScreen.tsx"), /Equipped · Saved/);
  const customize = read("./economy/CustomizeScreen.tsx");
  assert.doesNotMatch(customize, /Equipped · Saved/);
  assert.match(customize, /Preview · not saved/);
  assert.match(customize, /justSaved \? \{ label: "Saved"/);
});
