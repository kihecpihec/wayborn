// Level progress and the reward roadmap (design/places profile 09, 10, 12), and past rewards (design/journeys 32).
import { Fragment, useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { Figure, PlaceRow, campGround, type CampLife } from "../places/Camp";
import { GearArt, GearCard, PixelArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, UnderScene, useLargeText, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Appear, ArtRow, Button, Icon, InfoNotice, PlaceThemeProvider, ProgressTrack, Segmented, Tap, color, haptics, placeThemes, places, useReduceMotion } from "../ui";
import { honorName, levelProgress, nextLevelReward, numberRanges } from "./model";
import { LEVEL_ITEMS, PATHS, PATH_NAMES, levelCoins, levelXp, signaturePath, stepName, type Path } from "./rules";
import { ProgressState, ProgressUnavailable } from "./states";
import type { Grant } from "./types";

const COIN = require("../../assets/ui/coin.png");

const WALK_MS = 600;
const WALK_STEPS = 6;
/** Your place between two signposts; you walk up to it once, in steps. */
function Walker({ look, share }: { look: CampLife["look"]; share: number }) {
  const reduce = useReduceMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => (n >= WALK_STEPS ? n : n + 1)), WALK_MS / WALK_STEPS);
    return () => clearInterval(timer);
  }, []);
  // Whole art pixels, on the path's own curve.
  const x = Math.round((110 + 184 * share * (reduce ? 1 : step / WALK_STEPS)) / 4);
  const feet = Math.round(74 - (8 * (1 - Math.cos((Math.PI * x) / 97))) / 2);
  return <Figure look={look} x={x * 4} feet={feet * 4 + 8} />;
}

function Post({ level, x, y }: { level: number; x: number; y: number }) {
  const scale = useSceneScale();
  return (
    <View style={[styles.post, { left: x * scale, top: y * scale, width: 64 * scale, height: 38 * scale }]}>
      <AppText variant="postNumber" chrome maxFontSizeMultiplier={1} style={styles.postNumber}>{level}</AppText>
    </View>
  );
}

const levelScene = (level: number, share: number, look: CampLife["look"]): PlaceArt => ({
  source: require("../../assets/places/profile/level-trail.png"), above: places.levelDay, width: 392, height: 344, anchor: 100, scrolls: true,
  children: () => (
    <>
      <Post level={level} x={19} y={197} />
      <Post level={level + 1} x={303} y={165} />
      <Walker look={look} share={share} />
    </>
  ),
});
const levelNight: PlaceArt = { source: require("../../assets/places/profile/level-night.png"), above: places.levelNight, width: 392, height: 344, anchor: 100, scrolls: true };

/** The trail at night: nothing is saved here yet, or it is still loading (12). */
function LevelsUnknown({ title, testID, what, onBack }: { title: string; testID: string; what: string; onBack: () => void }) {
  const { status, refresh } = useEconomy();
  const loading = status === "loading";
  return (
    <PlaceScreen testID={testID} place="camp" headerPlace="camp" ground={campGround} art={levelNight} header={<PlaceNavHeader title={title} onBack={onBack} />}>
      {(bottom) => (
        <UnderScene from={300} headerEnd={100} bottom={bottom} style={styles.unknown}>
          <View testID={loading ? "progress-loading" : "progress-offline"} style={styles.unknown}>
            <View style={styles.unknownMark}>
              {loading ? <ActivityIndicator color={color.accent} accessibilityLabel="Loading" /> : <Icon name="cloudOff" size={32} color={placeThemes.camp.icon} />}
            </View>
            <AppText variant="stateTitle" align="center" accessibilityRole="header" style={styles.unknownTitle}>{loading ? "Checking your progress" : "No saved progress"}</AppText>
            <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.unknownLine}>
              {loading ? "Loading your confirmed XP and rewards." : `Connect to check ${what}.`}
            </AppText>
          </View>
          {loading ? null : <Button label="Try again" icon="retry" onPress={() => void refresh()} style={styles.unknownAction} />}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

export function LevelProgressScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const large = useLargeText();
  const [help, setHelp] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view) return <LevelsUnknown title="Level progress" testID="level-screen" what="your level and rewards" onBack={back} />;
  const { start, end, remaining, next } = levelProgress(view.xp, view.level);
  const item = LEVEL_ITEMS.find((entry) => entry.level > view.level);
  const reward = item ?? nextLevelReward(view.level);
  const coins = levelCoins(reward.level);
  const away = `${grouped(remaining)} XP to level ${next}`;
  return (
    <PlaceScreen testID="level-screen" place="camp" headerPlace="camp" ground={campGround}
      art={levelScene(view.level, Math.min(1, (view.xp - start) / (end - start)), economy.look)}
      header={<PlaceNavHeader title={`Level ${view.level}`} onBack={back}
        actions={[{ icon: "help", label: "How XP works", onPress: () => setHelp((value) => !value) }]} />}>
      {(bottom) => (
        <UnderScene from={346} headerEnd={100} bottom={bottom}>
          {help ? (
            <Appear rise={-6} style={styles.help}>
              <InfoNotice testID="level-help" icon="info" iconColor={placeThemes.camp.icon} text="Adventure and goal XP both count. Your level stays with you." />
            </Appear>
          ) : null}
          <View testID={large ? "level-large" : undefined}>
            <AppText variant="levelTotal" tone="textAccent" align="center">{`${grouped(view.xp)} XP`}</AppText>
            <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.confirmed}>Confirmed</AppText>
          </View>
          <View style={styles.track}>
            <ProgressTrack height={9} value={view.xp - start} max={end - start} label={`Level ${view.level}, ${away}`} />
          </View>
          <AppText variant="boardLine" align="center" style={styles.away}>{away}</AppText>
          <View style={styles.next}>
            {/* Large text leaves the art out and puts the coins under the words. */}
            <GearCard testID="level-next" height={72} stacked={large} title={reward.name} detail={`Level ${reward.level}  ·  ${reward.slot}`}
              art={large ? undefined : item ? <GearArt id={item.id} /> : <PixelArt source={SYMBOL_ICONS.expedition} />}
              note={coins ? `+${coins} coins` : undefined} onPress={item ? () => router.push(`/item/${item.id}`) : undefined} />
          </View>
          <View style={styles.links}>
            <PlaceRow testID="open-roadmap" icon="map" title="Reward roadmap" height={50} rule={view.history.length > 0} onPress={() => router.push("/profile/level-rewards")} />
            {view.history.length ? <PlaceRow testID="open-past-rewards" icon="history" title="Past rewards" height={50} rule={false} onPress={() => router.push("/profile/past-rewards")} /> : null}
          </View>
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

type Step = { level: number; id: string | null; name: string };
/** The road (10): a stone every 19 art pixels from 50, left and right of it in turn. */
const STONES = 7;
const stoneAt = (i: number) => ({ x: i % 2 ? 17 : 12, y: 50 + i * 19 });
const ROAD_TOP = 38;
const road = {
  grey: require("../../assets/places/profile/road.png"),
  walked: require("../../assets/places/profile/road-walked.png"),
  more: require("../../assets/places/profile/road-more.png"),
  reached: require("../../assets/places/profile/road-stone-reached.png"),
  next: require("../../assets/places/profile/road-stone-next.png"),
  later: require("../../assets/places/profile/road-stone-later.png"),
} satisfies Record<string, ImageSourcePropType>;

/** How far down the road, in art pixels, this much XP is. `from` is the level the road starts at. */
function walkedTo(xp: number, steps: readonly Step[], from: number) {
  const marks = [{ xp: levelXp(from), y: ROAD_TOP }, ...steps.map((step, i) => ({ xp: levelXp(step.level), y: stoneAt(i).y }))];
  const next = marks.findIndex((mark) => mark.xp > xp);
  if (next < 0) return 212;
  if (next === 0) return 0;
  const [a, b] = [marks[next - 1], marks[next]];
  return Math.round(a.y + ((xp - a.xp) / (b.xp - a.xp)) * (b.y - a.y));
}

function RoadLife({ steps, xp, level, nextAt, from }: { steps: readonly Step[]; xp: number; level: number; nextAt: number; from: number }) {
  const scale = useSceneScale();
  const px = 4 * scale;
  const piece = (source: ImageSourcePropType, x: number, y: number, w: number, h: number) => (
    <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ position: "absolute", left: x * px - scale, top: y * px, width: w * px, height: h * px }, pixelated]} />
  );
  return (
    <>
      {/* Plain ground under a list that is longer than the picture. */}
      {[0, 1, 2, 3, 4].map((n) => <Fragment key={n}>{piece(road.more, 0, 212 + n * 24, 98, 24)}</Fragment>)}
      <View style={[styles.walked, { height: walkedTo(xp, steps, from) * px }]}>{piece(road.walked, 0, 0, 98, 212)}</View>
      {steps.slice(0, STONES).map((step, i) => {
        const { x, y } = stoneAt(i);
        const art = step.id ? <GearArt id={step.id} cell={3 * scale} /> : <PixelArt source={SYMBOL_ICONS.expedition} size={45 * scale} />;
        return (
          <Fragment key={step.level}>
            {piece(step.level <= level ? road.reached : step.level === nextAt ? road.next : road.later, x - 9, y - 8, 19, 18)}
            <View style={[styles.onStone, { left: x * px - scale - 40 * scale, top: y * px - 40 * scale, width: 80 * scale, height: 80 * scale }]}>{art}</View>
          </Fragment>
        );
      })}
    </>
  );
}

export function RoadmapScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const scale = useSceneScale();
  const view = economy.progression;
  const level = view?.level ?? 1;
  const [range, setRange] = useState<"low" | "high">(level >= 40 ? "high" : "low");
  const [payouts, setPayouts] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view) return <LevelsUnknown title="Reward roadmap" testID="roadmap-screen" what="your levels" onBack={back} />;
  const shown = LEVEL_ITEMS.filter((item) => (range === "low" ? item.level <= 40 : item.level > 40));
  const nextAt = nextLevelReward(level).level;
  const firstPatch = nextLevelReward(Math.max(level, 100)).level;
  const steps: Step[] = [
    ...shown.map((item) => ({ level: item.level, id: item.id as string | null, name: item.name })),
    ...(range === "high" ? [firstPatch, firstPatch + 25].map((at) => ({ level: at, id: null, name: `Expedition ${at}` })) : []),
  ];
  /** The frame's y under the header, which ends at 152. */
  const at = (y: number) => (y - 152) * scale;
  const { surface, button, textSecondary } = placeThemes.campHeader;
  return (
    <PlaceScreen testID="roadmap-screen" place="camp" headerPlace="campHeader" ground={places.roadGrass} contentKey={range}
      art={{
        source: road.grey, above: places.roadGround, width: 392, height: 848, anchor: 152, scrolls: true,
        children: () => <RoadLife steps={steps} xp={view.xp} level={level} nextAt={nextAt} from={range === "low" ? 1 : 40} />,
      }}
      header={
        <PlaceNavHeader title="Reward roadmap" onBack={back}>
          <Segmented label="Levels" value={range} onChange={setRange} options={[{ value: "low", label: "Levels 1–40" }, { value: "high", label: "Level 41+" }]} />
        </PlaceNavHeader>
      }>
      {(bottom) => (
        <View style={{ paddingBottom: bottom.inset + bottom.banner + 16 }}>
          <View style={{ height: at(166 + steps.length * 76) }}>
            {steps.map((step, i) => {
              const reached = step.level <= level;
              const isNext = step.level === nextAt;
              const id = step.id;
              // A reached patch is in the list of crests; one still ahead has nothing to open.
              const open = id ? () => router.push(`/item/${id}`) : reached ? () => router.push("/profile/honors/crests") : undefined;
              const state = reached ? "Owned" : isNext ? "Next" : undefined;
              const detail = [`Level ${step.level}`, `${grouped(levelXp(step.level))} XP`];
              return (
                <Tap key={step.level} testID={id ? `reward-${id}` : `patch-${step.level}`} disabled={!open} accessibilityRole={open ? "button" : "text"}
                  accessibilityLabel={[step.name, ...detail, state ?? "Locked"].join(", ")}
                  onPress={() => {
                    haptics.selection();
                    open?.();
                  }}
                  style={[styles.plate, { top: at(170 + i * 76), left: 112 * scale, right: 16 * scale, height: 60 * scale, backgroundColor: isNext ? button : surface }]}>
                  <View style={styles.plateText}>
                    <AppText variant="noteTitle" chrome maxFontSizeMultiplier={1.3} numberOfLines={1}>{step.name}</AppText>
                    <AppText variant="noteLine" chrome maxFontSizeMultiplier={1.3} numberOfLines={1} tone="textSecondary">{detail.join("  ·  ")}</AppText>
                  </View>
                  {state ? <AppText variant="noteKicker" chrome maxFontSizeMultiplier={1.3} tone={reached ? "textSuccess" : "textAccent"}>{state}</AppText> : null}
                  {open ? <Icon name="chevronRight" size={17} color={textSecondary} /> : null}
                </Tap>
              );
            })}
          </View>
          <PlaceThemeProvider place="campHeader">
            <View style={[styles.coins, { marginTop: -2 * scale, marginLeft: 112 * scale, marginRight: 16 * scale, backgroundColor: surface }]}>
              <Tap testID="coin-rewards" accessibilityRole="button" accessibilityLabel="Coin rewards" accessibilityState={{ expanded: payouts }} aria-expanded={payouts}
                onPress={() => {
                  haptics.selection();
                  setPayouts((value) => !value);
                }} style={styles.coinsHead}>
                <PixelArt source={COIN} size={22} />
                <AppText variant="noteTitle" style={styles.plateText}>Coin rewards</AppText>
                <View style={payouts && styles.turned}><Icon name="chevronRight" size={17} color={textSecondary} /></View>
              </Tap>
              {payouts ? (
                <Appear rise={-6}>
                  <AppText variant="stripLine" tone="textSecondary" testID="coin-rewards-detail" style={styles.payouts}>
                    {range === "low"
                      ? "Levels 2–24 pay 5 Coins each, except levels 5 and 10. Those achievements pay 15 and 50 Coins instead. Levels 25–49 pay 8 each."
                      : "From level 50, each level pays 10 Coins. After level 100, a new numbered patch arrives every 25 levels."}
                  </AppText>
                </Appear>
              ) : null}
            </View>
          </PlaceThemeProvider>
        </View>
      )}
    </PlaceScreen>
  );
}

export const grantIcon = (grant: Grant) =>
  grant.kind === "item" ? itemIcon(grant.ref)
    : grant.kind === "backdrop" ? BACKDROP_THUMBS[grant.ref]
    : grant.kind === "patch" ? SYMBOL_ICONS.expedition
      : grant.kind === "crest" ? SYMBOL_ICONS.triple_compass
        : SYMBOL_ICONS[grant.ref] ?? SYMBOL_ICONS.expedition;

/** What one path granted earlier, by name: "Emblem and title". */
function earned(path: Path, keys: string[]) {
  const names = keys.map((key) => Number(key.split(":")[1])).filter(Number.isFinite).sort((a, b) => a - b)
    .map((days) => {
      const name = stepName(path, days);
      return name.startsWith(`${PATH_NAMES[path]} `) ? name.slice(PATH_NAMES[path].length + 1) : name;
    });
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
  return list.charAt(0).toUpperCase() + list.slice(1);
}

/** What the first grant added from earlier play, grouped so a long history stays readable. */
export function PastRewardsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const history = view?.history ?? [];
  const coins = history.reduce((sum, grant) => sum + grant.coins, 0);
  // Levels 5 and 10 pay through their achievements, so those levels belong to the range too.
  const levels = history.flatMap((grant) => {
    const level = /^(?:level:(\d+):coins|achievement:level_(\d+))$/.exec(grant.key);
    return level ? [Number(level[1] ?? level[2])] : [];
  });
  const rank = (id: string) => LEVEL_ITEMS.find((item) => item.id === id)?.level ?? Number.MAX_SAFE_INTEGER;
  const items = history.filter((grant) => grant.kind === "item").sort((a, b) => rank(a.ref) - rank(b.ref));
  const catalog = (id: string) => economy.state?.catalog.find((item) => item.id === id);
  const itemSource = (id: string) => {
    const level = LEVEL_ITEMS.find((item) => item.id === id)?.level;
    const path = signaturePath(id);
    return level ? `Level ${level}` : path ? PATH_NAMES[path] : "Equipment";
  };
  const honors = () => router.push({ pathname: "/profile/collection", params: { section: "honors" } });
  // design/journeys 32: 86 pt rows, the coin total as a gold note.
  const row = (id: string, image: ImageSourcePropType, title: string, detail: string | string[], onPress: () => void, note?: string) => (
    <ArtRow key={id} testID={`past-${id}`} art={image} title={title} detail={detail} onPress={onPress} height={86}
      note={note ? { label: note, tone: "textAccent" } : undefined} />
  );
  return (
    <PushedScreen place="camp" title="Past rewards" testID="past-rewards-screen" onBack={back}>
      {!view ? <ProgressUnavailable what="your past rewards" /> : !history.length ? (
        <ProgressState testID="past-empty" stage="character" mark="history" title="You’re up to date"
          body="All verified rewards are already in your collection and wallet." action={{ label: "Done", icon: "check", onPress: back }} />
      ) : (
        <>
          <AppText variant="blockHeading" accessibilityRole="header" style={styles.earlier}>Earlier adventures</AppText>
          <View style={styles.pastRows}>
            {coins ? row("coins", COIN, levels.length ? `${levels.length === 1 ? "Level" : "Levels"} ${numberRanges(levels)}` : "Level achievements",
              "Level rewards", () => router.push("/profile/wallet"), `+${grouped(coins)} coins`) : null}
            {PATHS.map((path) => {
              const honors = history.filter((grant) => grant.ref === path);
              if (!honors.length) return null;
              const days = Math.max(...honors.map((grant) => Number(grant.key.split(":")[1])));
              return row(path, SYMBOL_ICONS[path], PATH_NAMES[path], [`${days} ${days === 1 ? "day" : "days"}`, earned(path, honors.map((grant) => grant.key))],
                () => router.push(`/goals/rewards/${path}`));
            })}
            {history.filter((grant) => grant.kind === "crest").map((grant) => row(grant.key, grantIcon(grant) as ImageSourcePropType, honorName(grant.key), "Crest earned", honors))}
            {history.filter((grant) => grant.kind === "patch").map((grant) => row(grant.key, grantIcon(grant) as ImageSourcePropType, honorName(grant.key), "Patch", honors))}
            {items.map((grant) => row(grant.ref, itemIcon(grant.ref), catalog(grant.ref)?.name ?? grant.ref, itemSource(grant.ref), () => router.push(`/item/${grant.ref}`)))}
            {history.filter((grant) => grant.kind === "backdrop").map((grant) => row(grant.key, BACKDROP_THUMBS[grant.ref] as ImageSourcePropType, honorName(grant.key), "Backdrop",
              () => router.push({ pathname: "/profile/customize", params: { section: "backdrops" } })))}
          </View>
          {view.unknownLoops ? (
            <View style={styles.notice}>
              <InfoNotice testID="unknown-history" icon="info" iconColor={color.info} minHeight={83} text="Some earlier loops have no record. Only verified days count." />
            </View>
          ) : null}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/places profile 09: the posts' faces, the total at 346, "Confirmed" 388, the track 422, the line 442, the next
  // reward 480 and the rows from 566.
  post: { position: "absolute", alignItems: "center", justifyContent: "center" },
  postNumber: { color: places.ink },
  help: { marginTop: 8, marginBottom: 8 },
  confirmed: { marginTop: 2 },
  track: { marginTop: 14 },
  away: { marginTop: 11 },
  next: { marginTop: 17 },
  links: { marginTop: 13, gap: 1 },
  // 12: the mark over the edge of the scene at 300, the title 398, the line 448, Try again 500.
  unknown: { alignItems: "stretch" },
  unknownMark: { alignSelf: "center", width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.camp.surface },
  unknownTitle: { marginTop: 26, lineHeight: 36 },
  unknownLine: { marginTop: 14 },
  unknownAction: { marginTop: 30 },
  // 10: plates of 262 × 60 from x 112, a row every 76 from 166, Coin rewards at 696.
  walked: { position: "absolute", left: 0, right: 0, top: 0, overflow: "hidden" },
  onStone: { position: "absolute", alignItems: "center", justifyContent: "center" },
  plate: { position: "absolute", flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, borderRadius: 14 },
  plateText: { flex: 1, gap: 1 },
  coins: { borderRadius: 14, paddingHorizontal: 14 },
  coinsHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  turned: { transform: [{ rotate: "90deg" }] },
  payouts: { paddingBottom: 14 },
  // design/journeys 32: the head at 137, rows of 86 from 194, the notice at 504.
  earlier: { marginTop: 24, lineHeight: 29 },
  pastRows: { marginTop: 18 },
  notice: { marginTop: 42 },
});
