import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const open = async (id) => {
    await page.goto("http://127.0.0.1:8188/?screen=" + id);
    await page.getByTestId("frame").waitFor();
  };
  const click = (label) => page.getByText(label, { exact: true }).first().click();
  const see = (label) => page.getByText(label, { exact: true }).first().waitFor();
  const external = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== "127.0.0.1")
      external.push(new URL(request.url()).hostname);
  });
  await open("overview");
  await click("Full standings");
  await see("Northgate");
  await click("Your contribution");
  await see("188 cells · Walk");
  await open("guilds");
  await click("Individual");
  await see("Walk");
  await click("Cycle");
  await see("381 pts");
  await click("Run");
  await see("Some places are private");
  await click("Cycle");
  await click("Visibility");
  assert.equal(await page.getByRole("switch").isChecked(), false);
  await page.getByRole("switch").click();
  await click("Done");
  await see("You appear on global boards");
  await see("381 pts");
  await open("rules");
  await see("One point per cell");
  await click("Schedule");
  await see("Monday at 00:00 UTC");
  await click("Rewards");
  await see("100 / 60 / 40");
  await open("review");
  await see("24-hour review");
  assert.equal(await page.getByText("Reveal rewards").count(), 0);
  await open("results");
  await click("Reveal rewards");
  await see("Podium pennant");
  await open("reset");
  await click("See the new season");
  await see("Discovery stays");
  await click("Season history");
  await see("Season 1");
  for (const state of ["offline", "error"]) {
    await open(state);
    await click("Try again");
    await see("Northgate");
  }
  await open("solo");
  await click("Individual");
  await see("Walk");
  await click("Guilds");
  await see("Playing solo");
  await open("gear");
  for (const item of ["Champion laurel", "Podium pennant", "Participation cap"]) {
    await click(item);
    assert.equal(await page.getByLabel(/Map sprite/).count(), 2);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open("reset");
  await see("Before reset");
  await see("After reset");
  await page.getByLabel("Your character").waitFor();
  await page.setViewportSize({ width: 1320, height: 940 });
  await open("guilds");
  await click("Field guide");
  await see("In the lead");
  await click("Summit");
  await see("Northgate");
  assert.equal(await page.getByText("In the lead").count(), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log("Gallery interactions passed");
} finally {
  await browser.close();
}
