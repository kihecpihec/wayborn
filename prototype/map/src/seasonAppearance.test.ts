import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeAvatar } from "./avatar/appearance.ts";
import { composedLargeUri, faceUri, miniUri, portraitUri, isShipped } from "./avatar/spriteUris.ts";
for (const base of ["masculine", "feminine"]) {
  test("season wearables survive all avatar paths on " + base, () => {
    for (const head of ["s1_cap", "s1_laurel", "s2_cap"]) {
      const look = { base, head, pack: "s1_pennant" };
      assert.equal(normalizeAvatar(look).head, head);
      assert.equal(normalizeAvatar(look).pack, "s1_pennant");
      assert.equal(isShipped(normalizeAvatar({ base, pack: "s1_pennant" })), false);
      for (const draw of [composedLargeUri, faceUri, portraitUri, miniUri])
        assert.notEqual(draw(look), draw({ base }));
      for (const draw of [composedLargeUri, miniUri]) assert.notEqual(draw(look), draw({ base, head }));
    }
  });
}
