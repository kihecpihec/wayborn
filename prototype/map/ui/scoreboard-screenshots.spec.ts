import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { gridDisk, latLngToCell } from "h3-js";
import { test, expect, type Page } from "@playwright/test";
import { registerOnly, skipSpecialization } from "./accountFixture";

import { bridgeWalkDatabase } from "./sqliteBridge";

// SCOREBOARD screens (design/scoreboard) against a disposable local Supabase with a SYNTHETIC boundary fixture.
// Runs only with SCOREBOARD_SHOTS set and only against 127.0.0.1:
//   SCOREBOARD_SHOTS=/tmp/sbshots npx playwright test ui/scoreboard-screenshots.spec.ts
const out = process.env.SCOREBOARD_SHOTS!;
const admin = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const dbUrl = () =>
  JSON.parse(execFileSync("npx", ["--yes", "supabase@2.122.1", "status", "-o", "json"], { cwd: process.env.SUPABASE_WORKDIR ?? __dirname + "/../../..", encoding: "utf8" })).DB_URL as string;
const sql = (text: string) => execFileSync("psql", ["-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", dbUrl(), "-c", text], { encoding: "utf8" }).trim();

const release = `fixture-si-ui-${randomBytes(3).toString("hex")}`;
const pool = gridDisk(latLngToCell(-38, -120, 11), 30).sort();
let next = 0;
function cellsIn(count: number, code: string) {
  const cells = pool.slice(next, (next += count));
  sql(`insert into cell_regions (version, cell, code, outside) values ${cells.map((c) => `('${release}', '${c}', '${code}', false)`).join(",")}`);
  return cells;
}
async function capture(user: string, cells: string[]) {
  const id=randomUUID();
  const at = Date.now() - 200;
  const { data, error } = await admin.rpc("finalize_expedition", {
    p_user: user, p_id: id, p_content_hash: "e".repeat(64), p_mode: "walk", p_rules_version: "h3-walk-segments-v1",
    p_started_at: at - 1_800_000, p_finished_at: at, p_distance_m: 900, p_accepted_samples: 12, p_rejected_samples: {},
    p_cells: [], p_received_at: null, p_capture: { rules: "capture-rules-v2", claimedAt: at, cells, loops: 1, rejected: {} },
  });
  expect(error).toBeNull();
  expect(data.status, JSON.stringify(data)).toBe("accepted");
  return id;
}
async function rival(name: string, cells: number) {
  const email = `${randomUUID()}@example.test`, password = randomUUID();
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const id = data.user!.id;
  expect((await admin.rpc("account_class_set", { p_user: id, p_class: "player" })).data.status).toBe("ok");
  const client = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await client.auth.signInWithPassword({ email, password });
  expect((await client.rpc("set_display_name", { p_name: name + randomBytes(2).toString("hex") })).data.status).toBe("ok");
  expect((await client.rpc("scoreboard_agree", { p_agreement: "scoreboard-disclosure-v1" })).data.status).toBe("ok");
  await capture(id, cellsIn(cells, "070"));
  return id;
}
const shot = async (page: Page, name: string) => {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/${name}.png` });
};

test.use({ deviceScaleFactor: 2 });
test.afterAll(async () => {
  if (out && !process.env.KEEP) sql(`delete from competitions where id in (select competition_id from scoreboard_rounds where boundary_version='${release}')`);
});
test("SCOREBOARD screens with a synthetic local round", async ({ page }) => {
  test.skip(!out, "SCOREBOARD_SHOTS requires a disposable local Supabase");
  test.setTimeout(300_000);
  page.setDefaultTimeout(10_000);
  expect(new URL(process.env.EXPO_PUBLIC_SUPABASE_URL!).hostname).toBe("127.0.0.1");
  fs.mkdirSync(out, { recursive: true });

  sql("insert into competition_settings values ('test_controls', 'on') on conflict do nothing");
  sql(`insert into boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
       values ('${release}', 'SI', '${randomBytes(32).toString("hex")}', 'synthetic UI fixture', 'test only', 'Synthetic fixture',
               'h3-r11-centre-inclusive-lower-code-v1', true)`);
  sql(`insert into municipalities values ('${release}', '070', 'Maribor'), ('${release}', '160', 'Hoče - Slivnica'), ('${release}', '001', 'Ajdovščina')`);
  sql(`update boundary_releases set sealed_at = now() where version = '${release}'`);
  const last = (await admin.from("competitions").select("round").eq("season_id", 1).order("round", { ascending: false }).limit(1).maybeSingle()).data?.round ?? 0;
  const { data: round } = await admin.from("competitions")
    .insert({ season_id: 1, round: Math.max(last + 1, 90_000), starts_at: new Date(Date.now() + 3_000).toISOString(), ends_at: new Date(Date.now() + 6 * 86_400_000).toISOString() })
    .select("id").single();
  expect((await admin.rpc("scoreboard_register_round", { p_competition: round!.id, p_boundary: release })).data.status).toBe("registered");
  sql(`update scoreboard_rounds set season_round=3 where competition_id='${round!.id}'`);
  await new Promise((resolve) => setTimeout(resolve, 3_500));
  expect((await admin.rpc("competition_tick", { p_now: new Date().toISOString(), p_competition: round!.id })).data.started).toBe(1);

  await bridgeWalkDatabase(page);

  const { email } = await registerOnly(page);
  await page.getByLabel("Player name", { exact: true }).fill(`Trail${randomBytes(2).toString("hex")}`);
  await page.getByRole("button", { name: "Save name", exact: true }).click();
  await skipSpecialization(page);
  await page.getByRole("button", { name: "Not now", exact: true }).click();
  // S27: no fix, so nothing is prefilled; the player chooses by hand.
  await expect(page.getByRole("heading", { name: "Where do you play?" })).toBeVisible();
  await shot(page, "S27-onboarding-area");
  await page.context().setGeolocation({ latitude: 45.815, longitude: 15.982, accuracy: 10 });
  await page.context().grantPermissions(["geolocation"]);
  await page.reload();
  // S18: the suggested country has no standings yet.
  await expect(page.getByText(/Croatia has no standings yet/)).toBeVisible();
  await shot(page, "S18-onboarding-abroad");
  await page.context().setGeolocation({ latitude: 46.499, longitude: 15.65, accuracy: 10 });
  await page.reload();
  await expect(page.getByTestId("onboarding-area-pick")).toContainText("Hoče");
  await shot(page, "S17-onboarding-suggestion");
  // A manual selection overrides the suggestion and survives the next foreground fix.
  await page.getByTestId("onboarding-area-pick").click();
  await page.getByText("Maribor", { exact: true }).click();
  await expect(page.getByText("Maribor", { exact: true })).toBeVisible();
  await shot(page, "S17-onboarding-area-chosen");
  await page.getByTestId("onboarding-area-continue").click();
  await page.getByRole("button", { name: "Skip intro", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Map", exact: true })).toBeVisible();

  const viewer = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!;
  expect((await admin.rpc("account_class_set", { p_user: viewer.id, p_class: "player" })).data.status).toBe("ok");
  const peers:string[]=[];
  for (const [name, n] of [["Maja", 24], ["Luka", 21], ["Tine", 19], ["Nika", 15], ["Jan", 13], ["Eva", 11]] as const) peers.push(await rival(name, n));
  const receipt=await capture(viewer.id, cellsIn(17, "070"));

  const cid=round!.id;
  sql(`insert into league_rounds(competition_id,locked_at) values ('${cid}',now());
    insert into league_seats(competition_id,player,tier,pool) values ${[viewer.id,...peers.slice(0,3)].map(id=>`('${cid}','${id}',2,1)`).join(",")};
    insert into league_choices(player,enabled) select player,true from league_seats where competition_id='${cid}'`);
  await page.goto("/frontier");
  await expect(page.getByTestId("frontier-overview")).toBeVisible();
  // Before the agreement: a private place and the invitation to join.
  await expect(page.getByTestId("standings-join")).toBeVisible();
  await shot(page, "S07-local-before-joining");
  await page.getByTestId("standings-join").click();
  await expect(page.getByTestId("standings-agreement")).toBeVisible();
  await shot(page, "S13-agreement");
  await page.getByTestId("standings-agree").click();
  await expect(page.getByTestId("standings-own")).toContainText("4");
  await expect(page.getByTestId("standings-own")).toContainText("3 pts to take 3rd");
  await expect(page.getByText(/Round 3 of 8/)).toBeVisible();
  await shot(page, "S01-local");
  // S01 sets the points apart from their unit ("17" over "PTS"), so read the pinned card's spoken summary.
  for (const [label, expected] of [["Run","0 points"],["Cycle","0 points"],["Walk","17 points"],["All activities","17 points"]]) {
    await page.getByTestId("standings-filter").click();
    if (label === "Run") await shot(page,"S04-filter");
    await page.getByRole("radio",{name:label,exact:true}).click();
    await expect(page.getByTestId("standings-own")).toHaveAccessibleName(new RegExp(`, ${expected}, `));
    await expect(page.getByTestId("standings-filter")).toContainText(label);
  }
  // Map level chip → standing peek: the rival to pass (19 − 17 + 1) and the lead over the next one (17 − 15).
  await page.goto("/");
  await page.getByTestId("map-player-chip").click();
  // S30 shows the rival's place and says the points to pass in the title and the row's spoken summary.
  await expect(page.getByTestId("standing-peek-own")).toContainText("4");
  await expect(page.getByText("3 pts to the podium", { exact: true })).toBeVisible();
  await expect(page.getByTestId("standing-peek-above")).toHaveAccessibleName(/3 pts to pass/);
  await expect(page.getByTestId("standing-peek-below")).toContainText("2 pts behind you");
  await shot(page, "map-standing-peek");
  await page.goto("/frontier");
  await page.getByRole("tab", { name: "National", exact: true }).click();
  await expect(page.getByText("Slovenia", { exact: true })).toBeVisible();
  await shot(page, "S02-national");
  // S35: equal points go to whoever reached them first, and the board says so (D31 S4).
  await capture(viewer.id, cellsIn(2, "070"));
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-own")).toContainText("1 pt to take 3rd");
  await expect(page.getByTestId("standings-tie")).toContainText(/reached 19 points first\./);
  await shot(page, "S35-tied");
  // S33: on the podium as "You", still pinned with the way to the next place.
  await capture(viewer.id, cellsIn(1, "070"));
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-own")).toContainText("2 pts to take 2nd");
  await expect(page.getByText("You", { exact: true })).toBeVisible();
  await shot(page, "S33-podium");
  // S34: in the lead, the pinned card has no bar.
  await capture(viewer.id, cellsIn(5, "070"));
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-own")).toContainText("You lead");
  await shot(page, "S34-leading");
  // Review 01 to 04: Leagues holds the player and guild leagues under one switch.
  await page.getByRole("tab", { name: "Leagues", exact: true }).click();
  await page.getByRole("tab", { name: "Guild", exact: true }).click();
  // S26: without a guild, the invitation to race as one.
  await expect(page.getByTestId("league-no-guild")).toContainText("Race as a guild");
  await shot(page,"S26-no-guild");
  await page.getByRole("tab",{name:"Individual",exact:true}).click();
  await expect(page.getByTestId("league-ranks")).toContainText("Silver league");
  await expect(page.getByText(/Join next round|Leave after this round/)).toHaveCount(0);
  await shot(page,"S23-league");
  // F15: the league heading opens the ladder; the current rank is the seat's tier only.
  await page.getByTestId("league-ranks").click();
  await expect(page.getByTestId("frontier-leagues")).toBeVisible();
  await expect(page.getByTestId("league-tier-silver")).toContainText("Current");
  await expect(page.getByTestId("league-tier-gold")).toContainText("Move up");
  await expect(page.getByTestId("league-tier-bronze")).toContainText("Move down");
  await shot(page,"F15-player-leagues");
  // No guild yet: the guild ladder marks no rank and shows no badge.
  await page.getByRole("tab",{name:"Guild",exact:true}).click();
  await expect(page.getByTestId("league-ladder-current")).toHaveCount(0);
  await expect(page.getByTestId("league-tier-bronze")).not.toContainText("Current");
  await shot(page,"S24-guild-leagues-no-guild");
  await page.goBack();
  await page.getByText("Rules and rewards", { exact: true }).click();
  await expect(page.getByText("Claim 10 different territories")).toBeVisible();
  await expect(page.getByText("Eight rounds per season")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("league-ranks")).toBeVisible();
  const players=[viewer.id,peers[0],peers[3],peers[4]];
  const script=players.map((user,i)=>{
    const guild=randomUUID(), name=["Heron","Northgate","Mossgate","Ember"][i]+randomBytes(2).toString("hex");
    return `insert into guilds(id,name,name_key,emblem) values ('${guild}','${name}',lower('${name}'),'${["heron","northgate","mossgate","ember"][i]}');
      insert into guild_members(user_id,guild_id,role) values ('${user}','${guild}','leader');
      insert into competition_rosters(competition_id,guild_id,members) values ('${cid}','${guild}',1);
      insert into competition_roster_members(competition_id,user_id,guild_id) values ('${cid}','${user}','${guild}');
      insert into league_seats(competition_id,guild,tier,pool) values ('${cid}','${guild}',3,1);`;
  }).join("\n");
  sql(script);
  await page.goto("/frontier?section=guilds");
  await expect(page.getByTestId("league-ranks")).toContainText("Gold guild league");
  await shot(page,"S03-guilds");
  await page.getByText("Rules and rewards", { exact: true }).click();
  // The guild league rules (design/journeys page 14): the roster, one territory per guild, the 15 highest contributions.
  await expect(page.getByText(/The 15 highest contributions make up the guild total/)).toBeVisible();
  await expect(page.getByText("One territory per guild", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("league-ranks")).toBeVisible();
  await page.getByTestId("league-ranks").click();
  await expect(page.getByText("Legend",{exact:true})).toBeVisible();
  await expect(page.getByTestId("league-tier-gold")).toContainText("Current");
  await shot(page,"S24-ranks");
  // The ladder card returns to its race.
  await page.getByTestId("league-ladder-current").click();
  await expect(page.getByTestId("league-ranks")).toBeVisible();
  // S29: the contribution opens its own screen with your share of the guild total.
  await page.getByTestId("league-contribution").click();
  await expect(page.getByTestId("league-contribution-screen")).toBeVisible();
  await expect(page.getByText("Renewals",{exact:true})).toBeVisible();
  await shot(page,"S29-contribution");

  await page.goto("/profile/standings");
  await expect(page.getByTestId("standings-settings")).toBeVisible();
  await shot(page, "S16-settings-standings");
  await page.getByRole("switch", { name: "Local standings" }).click();
  await expect(page.getByRole("switch", { name: "Local standings" })).not.toBeChecked();
  await page.goto("/profile/settings");
  await expect(page.getByTestId("settings-standings")).toContainText("National only");
  await shot(page, "S15-settings");
  await page.goto("/frontier?section=local");
  await expect(page.getByTestId("standings-own")).toContainText("Private place");
  await shot(page, "S07-local-hidden");
  await page.goto("/standings-area?mode=browse");
  await expect(page.getByText("Ajdovščina", { exact: true })).toBeVisible();
  await shot(page, "S14-browse");
  await page.goto("/adventure/"+receipt);
  await expect(page.getByTestId("result-standing")).toContainText("Maribor",{timeout:20000});
  await shot(page,"S22-result");
  await page.context().setGeolocation({latitude:45.815,longitude:15.982,accuracy:10});
  await page.context().grantPermissions(["geolocation"]);
  await page.goto("/frontier?section=local");
  await expect(page.getByText("You’re in Croatia now")).toBeVisible();
  await shot(page,"S19-country");
  await page.getByText("Browse Slovenia",{exact:true}).click();
  await expect(page.getByTestId("standings-own")).toContainText("Private place");
  sql(`update scoreboard_rounds set season_round=8 where competition_id='${cid}';
    update competitions set status='final' where id='${cid}';
    update competitions set status='released' where id='${cid}';
    select league_settle('${cid}')`);
  await page.goto("/frontier?section=guilds");
  await expect(page.getByText("Next season",{exact:true})).toBeVisible();
  await shot(page,"S25-season");
});
