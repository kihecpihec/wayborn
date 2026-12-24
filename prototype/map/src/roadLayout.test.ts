import assert from "node:assert/strict";
import { test } from "node:test";
import { sceneEnd, SCENE, signSize, titledEnd } from "./entry/roadLayout";

test("the whole scene shows when the step fits under it", () => {
  assert.equal(sceneEnd({ view: 844, body: 300, most: SCENE, least: 200 }), 480);
});

test("the scene gives way to a longer step, and never gets shorter than its least", () => {
  assert.equal(sceneEnd({ view: 667, body: 300, most: SCENE, least: 200 }), 367);
  assert.equal(sceneEnd({ view: 667, body: 600, most: SCENE, least: 200 }), 200);
  assert.equal(sceneEnd({ view: 844, body: 100, most: 150, least: 200 }), 150);
});

test("a title in the scene never runs over the player's face", () => {
  const phone = { most: 334, clear: 251, road: 99 };
  assert.equal(titledEnd({ ...phone, view: 844, body: 500, typing: false }), 334);
  assert.equal(titledEnd({ ...phone, view: 667, body: 480, typing: false }), 251);
  // The keyboard is up: the player and the title never share the space between the two.
  assert.equal(titledEnd({ ...phone, view: 508, body: 420, typing: true }), 99);
  assert.equal(titledEnd({ ...phone, view: 600, body: 420, typing: true }), 99);
  assert.equal(titledEnd({ ...phone, view: 800, body: 500, typing: true }), 300);
});

test("a short name keeps the sign's size, a longer one shrinks on one line", () => {
  assert.deepEqual(signSize("Maribor", 24, 130), { size: 24, lines: 1 });
  const longer = signSize("Slovenj Gradec", 24, 130);
  assert.equal(longer.lines, 1);
  assert.ok(longer.size >= 14 && longer.size < 24);
});

test("a long town goes over two lines, one long word never does", () => {
  const town = signSize("Sveta Trojica v Slovenskih goricah", 24, 130);
  assert.equal(town.lines, 2);
  assert.ok(town.size > 0 && town.size <= 16);
  assert.equal(signSize("Abcdefghijklmnopqrst", 24, 130).lines, 1);
  assert.ok(Number.isFinite(signSize("", 24, 130).size));
});
