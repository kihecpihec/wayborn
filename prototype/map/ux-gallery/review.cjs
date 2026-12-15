/* global areas, show */
const { chromium } = require("@playwright/test");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const out = process.env.GALLERY_OUTPUT;
async function review() {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 1370, height: 1110 },
    });
    p.setDefaultTimeout(3000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && r.url().startsWith("http://127.0.0.1:8260/"))
        errors.push(r.url());
    });
    await p.goto("http://127.0.0.1:8260/", { timeout: 90000 });
    const states = await p.evaluate(() =>
      areas.flatMap(([label, variants], i) =>
        Object.keys(variants).map((s) => [s, i]),
      ),
    );
    for (const [s, i] of states) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(s))
        continue;
      await p.evaluate(([i, s]) => show(i, s), [i, s]);
      await p
        .waitForFunction(
          (s) =>
            Array.from(document.querySelectorAll("article > iframe")).every(
              (f) =>
                f.contentWindow.location.search.endsWith("&s=" + s) &&
                f.contentDocument.querySelector("#root")?.innerText.trim(),
            ),
          s,
          { timeout: 13000 },
        )
        .catch(() => errors.push(s + " failed to load"));
      await p.waitForTimeout(
        ["map", "confirmed", "clock", "pending", "rejected"].includes(s)
          ? 1600
          : 1100,
      );
      const frames = p
        .mainFrame()
        .childFrames()
        .filter((f) => f.url().includes("/screen?"));
      if (await p.locator("#design iframe").count()) {
        await p
          .frameLocator("#design iframe")
          .locator("#root")
          .getByText(/.+/)
          .first()
          .waitFor({ state: "visible", timeout: 18000 });
      }
      const texts = await Promise.all(
        frames.map((f) => f.locator("body").innerText()),
      );
      console.log(
        s,
        texts.map((t) => t.replace(/[\n\uE000-\ufaff]+/g, " ").slice(0, 45)),
      );
      if (out) {
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(out + "/" + s + ".txt", texts.join("\n---\n"));
        await p.screenshot({ path: out + "/" + s + ".png" });
      }
      if (await p.locator("#source").isEnabled()) {
        await p.locator("#source").click();
        const ref = p.locator("#design img");
        if (await ref.count()) await ref.evaluate((img) => img.decode());
        else await p.locator("#proposal").waitFor({ state: "visible" });
      }
      assert.equal(frames.length, 2);
      const current = frames.find((f) => f.url().includes("v=updated"));
      const label = (t) => current.getByText(t, { exact: true }).first();
      const click = async (t) => label(t).click();
      const expectText = async (t) => label(t).waitFor({ state: "visible" });
      try {
        switch (s) {
          case "location":
            await click("Not now");
            await expectText("Lift the fog.");
            break;
          case "intro":
            await click("Next");
            await expectText("Make your mark.");
            break;
          case "map":
            await click("Pause");
            await click("Resume");
            await expectText("Pause");
            break;
          case "confirmed":
            for (const t of ["+100 XP", "+60 XP", "+40 XP"])
              await expectText(t);
            await click("Friends can see this adventure");
            await click("Stop sharing");
            await expectText("Only you can see this");
            break;
          case "clock":
            await click("Try again now");
            await expectText("Saved on this device · waiting to sync");
            break;
          case "pending":
            await expectText("Saved on this device · waiting to sync");
            break;
          case "sharing":
            await click("Private");
            await click("Friends");
            break;
          case "goal":
            await click("What counts?");
            await expectText("Hide details");
            break;
          case "guild":
            await current.getByTestId("guild-territory-card").click();
            await click("Show on map");
            await expectText("Start adventure");
            break;
          case "overview":
            await click("Full standings");
            await expectText("Guilds");
            break;
          case "members":
            await click("How scoring works");
            await expectText("How to score");
            break;
          case "rules":
            await click("Ties and visibility");
            await expectText("Ties");
            await click("Schedule");
            await click("Rewards");
            await expectText("Weekly rewards");
            break;
          case "review":
            assert.equal(await label("Reveal rewards").count(), 0);
            break;
          case "released":
            await click("Reveal rewards");
            await expectText("Your rewards");
            break;
          case "visibility":
            await current.getByLabel("Show on global boards").first().click();
            await click("Done");
            break;
          case "reward":
            await expectText("+100 coins");
            await expectText("Best individual reward");
            break;
          case "unlocks":
            await click("Participation cap");
            await current.getByTestId("item-sheet").waitFor();
            await expectText("Equipped look");
            break;
          case "gear":
            await click("Podium pennant");
            await click("Champion laurel");
            break;
          case "individual":
            await click("Run");
            await expectText("Maja");
            await click("Cycle");
            await expectText("Nika");
            break;
          case "profile":
            await click("Records");
            await click("Achievements");
            await click("Collection");
            await current.getByTestId("profile-pending").click();
            await expectText("Journal");
            break;
          case "notifications":
            await current.getByTestId("pref-quiet").click();
            await expectText("From");
            await expectText("Until");
            await click("How alerts work");
            await current.getByText(/Alerts hide names/).first().waitFor();
            break;
          case "error":
            await click("Try again");
            await expectText("Full standings");
            break;
        }
      } catch (e) {
        errors.push(s + ": " + e.message.slice(0, 160));
      }

      for (const body of texts)
        assert.ok(body.trim() && !body.includes("outside the review"), s);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
review().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
