import assert from "node:assert/strict";
import { test } from "node:test";
import { requestGuildFocus, takeGuildFocus } from "./guild/guildFocus.ts";

// A link to the own guild hands its About sheet to the hall exactly once; Members and Territory are pages of their own.
test("a requested guild view is taken once", () => {
  assert.equal(takeGuildFocus(), null);
  requestGuildFocus("about");
  assert.equal(takeGuildFocus(), "about");
  assert.equal(takeGuildFocus(), null);
});
