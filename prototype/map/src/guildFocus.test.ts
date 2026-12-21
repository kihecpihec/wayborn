import assert from "node:assert/strict";
import { test } from "node:test";
import { requestGuildFocus, takeGuildFocus } from "./guild/guildFocus.ts";

// Guild options: a link to the own guild hands its segment (or the About sheet) to the Guild tab exactly once.
test("a requested guild view is taken once", () => {
  assert.equal(takeGuildFocus(), null);
  requestGuildFocus("territory");
  assert.equal(takeGuildFocus(), "territory");
  assert.equal(takeGuildFocus(), null);
});

test("the latest request wins", () => {
  requestGuildFocus("members");
  requestGuildFocus("about");
  assert.equal(takeGuildFocus(), "about");
  assert.equal(takeGuildFocus(), null);
});
