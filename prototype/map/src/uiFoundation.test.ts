import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { icons } from "./ui/icons.ts";
import {
  bannerAppearance,
  gpsStatusAppearance,
  mapNoticeAppearance,
  syncStatusAppearance,
} from "./ui/statusAppearance.ts";
import {
  color,
  compositeOver,
  contrastRatio,
  fontFamilyTokens,
  layout,
  palette,
  places,
  space,
  tokenNumbers,
} from "./ui/tokens.ts";
import { assertDisplaySafe, fontFamily, typography } from "./ui/typography.ts";
import { xpBarSegments } from "./ui/xpBar.ts";

// design/tokens.json is exported from the Pencil variables and is the source of truth.
const exported = JSON.parse(
  readFileSync(new URL("../../../design/tokens.json", import.meta.url), "utf8"),
).variables as Record<string, { type: string; value: string | number }>;
const camel = (name: string) =>
  name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

test("every exported colour token exists in the app palette with the same value", () => {
  const colours = Object.entries(exported).filter(
    ([, v]) => v.type === "color",
  );
  assert.ok(colours.length > 30, "tokens.json should define the full palette");
  for (const [name, v] of colours)
    assert.equal(
      (palette as Record<string, string>)[camel(name)]?.toLowerCase(),
      String(v.value).toLowerCase(),
      `palette.${camel(name)} must equal tokens.json "${name}"`,
    );
  assert.equal(
    Object.keys(palette).length,
    colours.length,
    "palette has no colours outside tokens.json",
  );
});

test("spacing, numbers and font tokens match the export", () => {
  assert.deepEqual(space, { xs: 4, sm: 8, md: 16, lg: 24, xl: 40 });
  for (const k of ["xs", "sm", "md", "lg", "xl"] as const)
    assert.equal(space[k], exported[`space-${k}`].value);
  assert.equal(tokenNumbers.borderHud, exported["border-hud"].value);
  assert.equal(tokenNumbers.sheetRadius, exported["sheet-radius"].value);
  assert.equal(tokenNumbers.targetMin, exported["target-min"].value);
  assert.equal(fontFamilyTokens.display, exported["font-display"].value);
  assert.equal(fontFamilyTokens.body, exported["font-body"].value);
});

test("touch targets meet the 48 pt token and the 44 pt guideline", () => {
  assert.ok(layout.minTouchTarget >= 48);
  assert.ok(layout.buttonHeight >= 48);
  assert.ok(layout.fieldHeight >= 48);
  assert.ok(layout.listRowHeight >= 48);
  assert.ok(
    layout.glassButtonSize >= 44,
    "glass buttons are 44 pt with hitSlop to 48",
  );
});

// Text and essential UI on the dark native chrome must stay readable (ACCESS rule
// "readable text"). Translucent surfaces are composited over the navy base.
const ink = color.background;
const over = (surface: string, base: string = ink) =>
  compositeOver(surface, base);
const surfaces = {
  background: ink,
  card: color.surfaceCard,
  raised: over(color.surfaceRaised),
  glass: over(color.surfaceGlass),
  panel: over(color.surfacePanel),
  sheet: over(color.surfaceSheet),
  raisedOnSheet: over(color.surfaceRaised, over(color.surfaceSheet)),
};

test("text roles reach WCAG AA (4.5:1) on every dark surface they are used on", () => {
  const roles = [
    "textPrimary",
    "textSecondary",
    "textAccent",
    "textDanger",
    "textSuccess",
  ] as const;
  for (const role of roles)
    for (const [name, bg] of Object.entries(surfaces)) {
      const ratio = contrastRatio(color[role], bg);
      assert.ok(ratio >= 4.5, `${role} on ${name}: ${ratio.toFixed(2)}:1`);
    }
  const tertiary = contrastRatio(color.textTertiary, ink);
  assert.ok(
    tertiary >= 4.5,
    `textTertiary on background: ${tertiary.toFixed(2)}:1`,
  );
});

test("labels on filled controls reach 4.5:1", () => {
  const pairs: [string, string, string][] = [
    ["ink on gold primary", color.textOnGold, color.actionPrimary],
    ["ink on green confirmed chip", color.textOnGreen, color.success],
    [
      "gold on banner Map capsule",
      color.accent,
      over(color.accentTint, surfaces.panel),
    ],
    [
      "gold on notice action",
      color.accent,
      over(color.surfaceSecondaryAction, surfaces.panel),
    ],
    [
      "white on secondary button",
      color.textPrimary,
      over(color.surfaceSecondaryAction, surfaces.sheet),
    ],
    [
      "rival-soft on secondary button",
      color.textDanger,
      over(color.surfaceSecondaryAction, surfaces.sheet),
    ],
    ["Google label", color.googleLabel, color.googleSurface],
  ];
  for (const [name, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `${name}: ${ratio.toFixed(2)}:1`);
  }
});

test("focus, error and progress indicators reach the 3:1 non-text contrast", () => {
  const field = over(color.surfaceRaised);
  assert.ok(contrastRatio(color.accent, field) >= 3, "focused field stroke");
  assert.ok(contrastRatio(color.danger, field) >= 3, "error field stroke");
  assert.ok(
    contrastRatio(color.accent, over(color.progressTrack, surfaces.sheet)) >= 3,
    "XP fill vs track",
  );
  assert.ok(
    contrastRatio(color.accent, surfaces.glass) >= 3,
    "glass chip gold icons",
  );
});

test("Jersey 20 is never used for the approximation sign", () => {
  assert.throws(() => assertDisplaySafe("totalReward", "≈ +60 XP"), /Signika/);
  assert.throws(() => assertDisplaySafe("title", "≈ 1.3 ha"), /Signika/);
  assert.doesNotThrow(() => assertDisplaySafe("totalReward", "+60 XP"));
  assert.doesNotThrow(() => assertDisplaySafe("rewardValue", "≈ +60 XP"));
});

test("text on every paper, sign and place ground reaches 4.5:1 and progress bars 3:1 (design/places)", () => {
  const readable = (tone: string, ground: string, least: number, what: string) =>
    assert.ok(contrastRatio(tone, ground) >= least, `${what}: ${contrastRatio(tone, ground).toFixed(2)}`);
  for (const [kind, { fill }] of Object.entries(places.paper)) {
    readable(color.textInk, fill, 4.5, `ink on ${kind}`);
    if (kind !== "closed") readable(color.textInkSoft, fill, 4.5, `soft ink on ${kind}`);
    // The rule of the design: the filled part against its own paper. The value is always written beside it too.
    readable(places.bar[kind as keyof typeof places.bar], fill, 3, `bar on ${kind}`);
  }
  readable(color.textInkClosed, places.paper.closed.fill, 4.5, "an ended goal");
  for (const tone of [color.textInkDone, color.textInkFailed]) readable(tone, places.paper.ready.fill, 4.5, "a ready note's state");
  readable(color.textInkDone, places.paper.plain.fill, 4.5, "Collected");
  readable(color.textInkPinned, places.paper.pinned.fill, 4.5, "Pinned");
  readable(color.textInkPlaces, places.paper.places.fill, 4.5, "places");
  readable(color.textInkDays, places.paper.days.fill, 4.5, "days");
  readable(color.textInkDistance, places.paper.distance.fill, 4.5, "distance");
  readable(color.textInkDone, places.paper.loop.fill, 4.5, "a loop");
  readable(color.textInkSign, places.sign, 4.5, "a sign");
  for (const bar of Object.values(places.signBar)) readable(bar, places.sign, 3, "a sign's bar");
  readable(color.textOnWood, places.wood, 4.5, "wood");
  for (const page of places.road.pages) {
    readable("#c3d6ce", page, 4.5, "quiet text on the road");
    readable(color.danger, page, 4.5, "an error on the road");
  }
  readable(color.success, places.road.pages[4], 4.5, "a suggestion on the road");
  readable("#cde8d8", places.road.pages[5], 4.5, "quiet text on the season morning");
});

test("display styles use Jersey 20 and functional styles use Signika (design/journeys)", () => {
  const display = [
    "largeTitle",
    "totalReward",
    "title",
    "stat",
    "hudStat",
    "level",
    "cardReward",
    "wordmark",
    "entryTitle",
    "heroTitle",
    "onboardingTitle",
    "profileLevel",
    "sheetTitle",
    "coinValue",
    "coinSmall",
    "goalsTitle",
    "profileName",
    "goalLevel",
    "figure",
    "record",
    "campName",
    "hallName",
    "shelfName",
    "placeTitle",
    "lossWho",
    "sceneName", "outingTitle",
    "balance",
    "rewardTotal",
    "resultTotal",
    "pushedTitle",
    "windowHeading",
    "playerName",
    "unavailableTitle",
    "reportTitle",
    "goalDetailTitle",
    "claimTitle",
    "noteFigure",
    "weekFigure",
    "railTitle",
    "campNumber",
    "campNumberLong",
    "collectedTitle",
    "rewardName",
    "recordDistance",
    "honorTitle",
    "honorName",
    "coinBox",
    "aboutLine",
    "leaveTitle",
    "peakTitle",
    "campHeading",
    "contributionFigure",
    "seasonTitle",
    "goalStateTitle",
    "trialTitle",
    "roundRewards",
    "resultTitle",
    "stateTitle",
    "gateWordmark",
    "boardName",
    "roadHeading",
    "setupTitle",
    "choiceHeading",
    "promptTitle",
    "introTitle",
    "giantTitle",
    "crownName",
    "crownNameLong",
    "metalNumber",
    "duelNumber",
    "rowRank",
    "gapLine",
    "giantResult",
    "towerTier",
    "seasonPlace",
    "ruleNumber",
    "payCoins",
  ];
  for (const name of display) assert.ok(name in typography, `${name} is not a typography variant`);
  for (const [name, style] of Object.entries(typography)) {
    // Google's button label must use Google's own font (branding guidelines).
    const expected = display.includes(name)
      ? fontFamily.display
      : name === "googleLabel"
        ? fontFamily.googleBrand
        : /^Signika-/;
    if (typeof expected === "string")
      assert.equal(style.fontFamily, expected, name);
    else assert.match(style.fontFamily, expected, name);
    assert.ok(
      style.lineHeight >= style.fontSize,
      `${name} line height clips the glyphs`,
    );
    assert.ok(
      !("fontWeight" in style),
      `${name} must select weight by family, not fontWeight`,
    );
  }
});

test("the XP bar keeps a pending estimate separate from confirmed progress", () => {
  // M2-06: level 12 spans 6,600..7,800 XP; 7,480 confirmed and a +60 estimate.
  const bar = xpBarSegments({
    levelStartXp: 6600,
    levelEndXp: 7800,
    confirmedXp: 7480,
    estimatedXp: 60,
  });
  assert.ok(Math.abs(bar.confirmed - 880 / 1200) < 1e-9);
  assert.ok(Math.abs(bar.estimate - 60 / 1200) < 1e-9);
  // The estimate never changes the confirmed fill.
  const without = xpBarSegments({
    levelStartXp: 6600,
    levelEndXp: 7800,
    confirmedXp: 7480,
  });
  assert.equal(without.confirmed, bar.confirmed);
  assert.equal(without.estimate, 0);
});

test("the XP bar never overflows, goes negative or accepts an empty level", () => {
  const over = xpBarSegments({
    levelStartXp: 0,
    levelEndXp: 100,
    confirmedXp: 90,
    estimatedXp: 500,
  });
  assert.equal(over.confirmed, 0.9);
  assert.ok(
    Math.abs(over.estimate - 0.1) < 1e-9,
    "estimate is capped at the end of the track",
  );
  const below = xpBarSegments({
    levelStartXp: 100,
    levelEndXp: 200,
    confirmedXp: 50,
    estimatedXp: -20,
  });
  assert.deepEqual(below, { confirmed: 0, estimate: 0 });
  const full = xpBarSegments({
    levelStartXp: 0,
    levelEndXp: 100,
    confirmedXp: 250,
  });
  assert.deepEqual(full, { confirmed: 1, estimate: 0 });
  assert.throws(
    () =>
      xpBarSegments({ levelStartXp: 100, levelEndXp: 100, confirmedXp: 100 }),
    RangeError,
  );
});

test("every interface icon has an iOS SF Symbol and a Material Symbol for Android and web", () => {
  for (const [name, s] of Object.entries(icons)) {
    assert.ok(s.ios && s.android && s.web, name);
    assert.equal(s.web, s.android, `${name}: web uses the Material Symbol`);
  }
});

test("status variant sets cover every state drawn on page 03", () => {
  assert.deepEqual(Object.keys(syncStatusAppearance), [
    "waiting",
    "saving",
    "uploading",
    "retrying",
    "clock",
    "signin",
    "offline",
    "confirmed",
    "rejected",
  ]);
  assert.deepEqual(Object.keys(gpsStatusAppearance), [
    "good",
    "acquiring",
    "weak",
    "lost",
    "offline",
    "paused",
  ]);
  assert.deepEqual(Object.keys(mapNoticeAppearance), [
    "weak-gps",
    "gps-lost",
    "gps-unavailable",
    "permission",
    "offline",
    "tiles",
    "storage",
    "sample-cap",
  ]);
  assert.deepEqual(Object.keys(bannerAppearance), [
    "recording",
    "paused",
    "attention",
  ]);
  for (const look of [
    ...Object.values(syncStatusAppearance),
    ...Object.values(gpsStatusAppearance),
  ])
    assert.ok(look.icon in icons);
  // Only a server confirmation is green; nothing provisional looks confirmed.
  for (const [state, look] of Object.entries(syncStatusAppearance))
    assert.equal(look.surface === "green", state === "confirmed", state);
});

test("the map page and the tab bar are set in the app's own font (design/places/fonts)", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const page = read("./map/mapDocument.ts");
  assert.doesNotMatch(page.replaceAll(/Signika,\s*system-ui/g, ""), /system-ui/, "nothing is set in the phone's own font alone");
  assert.doesNotMatch(page, /Inter,/);
  for (const face of ["mapFontSemiBold", "mapFontBold", "mapFontTile"]) assert.match(read("./map/mapFont.ts"), new RegExp(`${face} =\\s+"[A-Za-z0-9+/=]{1000,}"`));
  assert.match(read("./navigation/AppTabs.tsx"), /fontFamily: fontFamily\.body700/);
});
