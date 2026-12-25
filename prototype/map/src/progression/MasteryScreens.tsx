// Mastery paths and Compass Trials (design/places goals 20 to 24; design/journeys 15, 16, 49, G05 in the places' colours).
// Days, ownership and the pin are the server's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { putOn } from "../avatar/appearance";
import { Character } from "../avatar/Character";
import { itemIcon, type Wearing } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { LoosePin, PaperTrack, SignArm, pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, useSceneScale, type PlaceArt, type PlaceBottom } from "../places/PlaceScreen";
import { useRecording } from "../WalkSession";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { ENTRANCE_ICONS, FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import {
  AppText,
  Button,
  FlatRow,
  Icon,
  InfoNotice,
  ModeArt,
  type IconName,
  type PlaceName,
  Rule,
  Appear,
  Tap,
  color,
  confirmAction,
  haptics,
  Land,
  placeThemes,
  places,
  usePlaceTheme,
} from "../ui";
import { comparison, entranceLead, kilometres, ladder, nextStep, objective, pathProgress, type Objective } from "./model";
import { ProgressUnavailable } from "./states";
import { BACKDROP_NAMES, BACKDROP_UNLOCKS, BACKDROPS, PATHS, PATH_NAMES, PATH_RULES, SIGNATURES, TRIAL_DISTANCE, type Path } from "./rules";
import type { Crest } from "./types";

const TRIAL = "trial:triple_compass";
const burst = require("../../assets/ui/goals/burst.png");
const stepIcon = (path: Path, kind: string) =>
  kind === "item" ? itemIcon(SIGNATURES[path].item)
    : kind === "palette" ? itemIcon(SIGNATURES[path].palette)
      : kind === "entrance" ? ENTRANCE_ICONS[path]
        // design/journeys 15 draws the title and the veteran honor with the path's frame.
        : kind === "frame" || kind === "title" || kind === "veteran" ? FRAME_ART[path]
          : SYMBOL_ICONS[path];
/** A step's name inside its own path: "Emblem", "Frame II", "Veteran Loopkeeper". */
const stepTitle = (path: Path, name: string) => {
  const short = name.startsWith(`${PATH_NAMES[path]} `) ? name.slice(PATH_NAMES[path].length + 1) : name;
  return short.charAt(0).toUpperCase() + short.slice(1);
};
const dayCount = (value: number, target: number) => `${value} / ${target} ${target === 1 ? "day" : "days"}`;

/** One private pin, with the native confirmation for replacing or removing it (T05, T06). */
export function usePin() {
  const economy = useEconomy();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const current = economy.progression?.pin?.objective ?? null;
  const change = async (next: string | null) => {
    const view = economy.progression;
    if (!view) return;
    const old = current ? objective(current, view) : null;
    if (old && current !== next) {
      const confirmed = await confirmAction(next
        ? { title: "Replace pin?", message: `Pin ${objective(next, view)?.title ?? "this"} instead of ${old.title}? Only you can see your pin.`, confirmLabel: "Replace pin", cancelLabel: "Cancel" }
        : { title: "Remove pin?", message: `${old.title} keeps its progress.`, confirmLabel: "Remove pin", cancelLabel: "Keep pinned" });
      if (!confirmed) return;
    }
    setBusy(true);
    setError(null);
    const saved = await economy.pinObjective(next);
    setBusy(false);
    if (saved) haptics.selection();
    else setError("Couldn’t update your pin. Check your connection and try again.");
  };
  return { current, error, busy, change };
}

function PinButton({ id }: { id: string }) {
  const pin = usePin();
  const pinned = pin.current === id;
  return (
    <>
      <Button label={pinned ? "Remove pin" : "Pin objective"} variant={pinned ? "secondary" : "primary"} icon={pinned ? "unpin" : "pin"}
        loading={pin.busy} onPress={() => void pin.change(pinned ? null : id)} />
      {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
    </>
  );
}

/** Where a pinned objective opens. */
export const objectiveRoute = (item: Objective): `/goals/mastery/${Path}` | "/goals/trial" => (item.path ? `/goals/mastery/${item.path}` : "/goals/trial");
export const objectiveIcon = (item: Objective) => (item.path ? stepIcon(item.path, item.max === 20 ? "item" : item.max === 50 ? "palette" : "emblem") : SYMBOL_ICONS.triple_compass);

/** The crossroads (design/places goals 20): it moves with the signs, which hang on its post, and the player stands below them, unless out on an adventure. */
export const crossroads = (look: Wearing, away: boolean): { art: PlaceArt; ground: string; place: PlaceName; headerPlace: PlaceName } => ({
  place: "crossroads",
  headerPlace: "boardHeader",
  ground: places.grass,
  art: {
    source: require("../../assets/places/goals/crossroads.png"), width: 390, height: 846, anchor: 153, above: places.skyTop, scrolls: true,
    children: (scale) => (away ? null : <Character look={look} cell={3 * scale} left={226 * scale} top={581 * scale} />),
  },
});

/** The Mastery segment of Goals (design/places goals 20, 21): a signpost arm per path with its next prize. */
export function MasterySection({ bottom }: { bottom: PlaceBottom }) {
  const router = useRouter();
  const economy = useEconomy();
  const recording = useRecording();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your mastery paths" />;
  const pinned = view.pin?.objective ? objective(view.pin.objective, view)?.path : null;
  return (
    <Appear testID="mastery-section" style={[styles.signs, { paddingBottom: bottom.inset + bottom.banner + 20 }]}>
      {PATHS.map((path, index) => {
        const days = view.days[path];
        const next = nextStep(path, days);
        const prize = stepTitle(path, next.name);
        const to = index % 2 ? "right" : "left";
        return (
          <Tap key={path} press="card" testID={`path-${path}`} accessibilityRole="button" style={index > 0 && styles.nextSign}
            accessibilityLabel={`${PATH_NAMES[path]}. ${PATH_RULES[path].action}. ${dayCount(days, next.days)}, next ${prize}${pinned === path ? ", pinned" : ""}`}
            onPress={() => {
              haptics.selection();
              router.push(`/goals/mastery/${path}`);
            }}>
            <SignArm to={to}>
              <View style={[styles.sign, to === "right" && styles.signRight]}>
                <AppText variant="signTitle" tone="textInk">{PATH_NAMES[path]}</AppText>
                <AppText variant="stripLine" tone="textInkSign" style={styles.signAction}>{PATH_RULES[path].action}</AppText>
                <PaperTrack value={days} max={next.days} height={9} colour={places.signBar[path]} track={places.signTrack} label={`${PATH_NAMES[path]}, ${days} of ${next.days} days`} />
                <View style={styles.signFoot}>
                  <AppText variant="stripReward" tone="textInk">{prize}</AppText>
                  <AppText variant="noteValue" tone="textInk">{dayCount(days, next.days)}</AppText>
                </View>
              </View>
              <Image source={stepIcon(path, next.kind)} resizeMode="contain" style={[styles.signPrize, to === "right" && styles.signPrizeRight, pixelated]} accessibilityIgnoresInvertColors />
              {pinned === path ? <LoosePin style={styles.signPin} /> : null}
            </SignArm>
          </Tap>
        );
      })}
      {recording ? (
        <View style={[styles.how, styles.howPill]}>
          <AppText variant="stripReward" align="center" testID="mastery-recording">Progress updates after confirmation.</AppText>
        </View>
      ) : (
        <>
        <View style={styles.playerSpace} />
        <Tap testID="open-mastery-how" accessibilityRole="button" accessibilityLabel="How mastery works" style={[styles.how, styles.howPill]}
          onPress={() => {
            haptics.selection();
            router.push("/goals/mastery-how");
          }}>
          <Icon name="help" size={19} color={color.textPrimary} />
          <AppText variant="stubTitle">How mastery works</AppText>
        </Tap>
        </>
      )}
    </Appear>
  );
}

/** The Trials cave (design/places goals 23, 24). Pushed, it sits higher: the crest keeps its place on the altar. */
export const trialsCave = {
  place: "cave" as const,
  headerPlace: "caveHeader" as const,
  ground: places.caveTop,
  art: { source: require("../../assets/places/goals/cave.png"), width: 390, height: 448, anchor: 152, above: places.caveTop, scrolls: true } satisfies PlaceArt,
};

/** Triple compass: its crest on the altar, then the three feats until it is earned, or what that one adventure did. */
function Trial({ bottom }: { bottom: PlaceBottom }) {
  const router = useRouter();
  const economy = useEconomy();
  const pin = usePin();
  const scale = useSceneScale();
  const view = economy.progression;
  if (!view) return <View style={styles.unavailable}><ProgressUnavailable what="Compass Trials" /></View>;
  const earned = view.honors.includes(TRIAL);
  const crest: Crest | null = earned ? (view.crest ?? null) : null;
  const explored = crest ? crest.newPlaces + Math.floor(crest.revisits / 5) : 0;
  const feats: { icon: IconName; title: string }[] = [
    { icon: "walk", title: `Walk ${TRIAL_DISTANCE.walk / 1000} km, run ${TRIAL_DISTANCE.run / 1000} km or cycle ${TRIAL_DISTANCE.cycle / 1000} km` },
    { icon: "compass", title: "Explore 20 places" },
    { icon: "route", title: "Close one valid loop" },
  ];
  return (
    <View style={[styles.trial, { paddingTop: 284 * scale, paddingBottom: bottom.inset + bottom.banner + 20 }]}>
      <View style={[styles.altar, { top: 126 * scale - 120 }]}>
        {earned ? <Land from={0.5} style={styles.light}><Image source={burst} resizeMode="contain" style={[styles.light, pixelated]} accessibilityIgnoresInvertColors /></Land> : null}
        <Image source={SYMBOL_ICONS.triple_compass} resizeMode="contain" style={[styles.crest, pixelated]} accessible accessibilityRole="image" accessibilityLabel="Triple compass crest" accessibilityIgnoresInvertColors />
      </View>
      <AppText variant="trialTitle" align="center" accessibilityRole="header">Triple compass</AppText>
      {earned ? (
        <>
          <AppText variant="noteTitle" tone="textSuccess" align="center" style={styles.trialLine} testID="trial-earned">Crest earned</AppText>
          {crest ? (
            <View style={styles.crestFigures} testID="trial-requirements">
              {[
                { value: kilometres(crest.distanceM), label: crest.mode === "walk" ? "Walk" : crest.mode === "run" ? "Run" : "Cycle" },
                { value: String(explored), label: explored === 1 ? "Place" : "Places" },
                { value: "1", label: "Valid loop" },
              ].map(({ value, label }) => (
                <View key={label} style={styles.crestFigure} accessible accessibilityLabel={`${label}: ${value}`}>
                  <AppText variant="sheetFigure" align="center">{value}</AppText>
                  <AppText variant="stripLine" tone="textSecondary" align="center">{label}</AppText>
                </View>
              ))}
            </View>
          ) : null}
          <AppText variant="sheetRow" tone="textSecondary" align="center" style={styles.once}>You can earn this crest once.</AppText>
          <View style={styles.trialAction}>
            <Button label="View collection" icon="award" onPress={() => router.push({ pathname: "/profile/collection", params: { section: "honors" } })} />
            {pin.current === TRIAL ? <Button variant="secondary" label="Remove pin" icon="unpin" loading={pin.busy} onPress={() => void pin.change(null)} /> : null}
            {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
          </View>
        </>
      ) : (
        <>
          <AppText variant="sheetRow" tone="textSecondary" align="center" style={styles.trialLine}>Complete all three in one adventure.</AppText>
          <View style={styles.feats} testID="trial-requirements">
            {feats.map((feat) => (
              <View key={feat.title} style={styles.feat}>
                <Icon name={feat.icon} size={21} color={placeThemes.cave.icon} />
                <AppText variant="stubTitle" style={styles.grow}>{feat.title}</AppText>
              </View>
            ))}
          </View>
          {comparison(view) ? <PlaceRow testID="open-trial-result" icon="calendar" title="Today’s result" height={46} onPress={() => router.push("/goals/trial-result")} /> : null}
          <View style={styles.trialAction}>
            <PinButton id={TRIAL} />
          </View>
        </>
      )}
    </View>
  );
}

/** One quiet line that opens more, under a rule in the place's colour (goals 22, 23). */
function PlaceRow({ testID, icon, title, height, onPress }: { testID: string; icon: IconName; title: string; height: number; onPress: () => void }) {
  const place = usePlaceTheme();
  return (
    <>
      <Rule />
      <Tap testID={testID} accessibilityRole="button" accessibilityLabel={title} style={[styles.placeRow, { minHeight: height }]}
        onPress={() => {
          haptics.selection();
          onPress();
        }}>
        <Icon name={icon} size={21} color={color.textPrimary} />
        <AppText variant="stubTitle" style={styles.grow}>{title}</AppText>
        <Icon name="chevronRight" size={20} color={place?.textSecondary ?? color.textSecondary} />
      </Tap>
    </>
  );
}

/** The Trials segment of Goals. */
export function TrialsSection({ bottom }: { bottom: PlaceBottom }) {
  return (
    <Appear testID="trials-section" style={styles.section}>
      <Trial bottom={bottom} />
    </Appear>
  );
}

const trail: PlaceArt = { source: require("../../assets/places/goals/trail.png"), width: 392, height: 416, anchor: 100, above: places.trailTop, scrolls: true };

export function PathScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { path: raw } = useLocalSearchParams<{ path: string }>();
  const path = PATHS.find((item) => item === raw) ?? "loopkeeper";
  const view = economy.progression;
  const signature = SIGNATURES[path];
  const [replay, setReplay] = useState(0);
  const scale = useSceneScale();
  const days = view?.days[path] ?? 0;
  const next = nextStep(path, days);
  const preview = putOn(economy.look, { slot: signature.slot.toLowerCase() as "head" | "outfit" | "pack", itemId: signature.item });
  const today = view ? pathProgress(path, view.today) : null;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/goals"));
  const todayNote = !today ? ""
    : today.done ? "Done"
      : path === "wayfarer" ? `${(Math.floor(today.value / 100) / 10).toString()} / ${today.target / 1000} km` : `${today.value} / ${today.target}`;

  // design/places goals 22: the player wears the prize at the end of the trail, then its days, today's task, All rewards
  // and the pin. Tapping the character plays the prize's entrance again.
  return (
    <PlaceScreen testID="path-screen" place="crossroads" headerPlace="boardHeader" ground={placeThemes.crossroads.background} art={trail}
      header={<PlaceNavHeader title={PATH_NAMES[path]} onBack={back} actions={[{ icon: "help", label: "How mastery works", testID: "path-help", onPress: () => router.push("/goals/mastery-how") }]} />}>
      {(bottom) => !view || !today ? (
        <View style={styles.unavailable}><ProgressUnavailable what="this path" /></View>
      ) : (
        <View style={[styles.path, { paddingBottom: bottom.inset + bottom.banner + 22 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Play the preview motion" onPress={() => setReplay((n) => n + 1)} style={styles.stage}>
            <CharacterShowcase scenery={false} look={preview} height={324 * scale} footX={216 * scale} footInset={42 * scale} entrance={entranceLead(preview, view.appearance, signature.item)} replay={replay} />
          </Pressable>
          <AppText variant="stripReward" tone="textAccent">Preview</AppText>
          <View style={[styles.line, styles.prizeLine]}>
            <AppText variant="prizeTitle" accessibilityRole="header" style={styles.grow}>{stepTitle(path, next.name)}</AppText>
            <AppText variant="sheetRowStrong" tone="textAccent">{dayCount(days, next.days)}</AppText>
          </View>
          <PaperTrack value={days} max={next.days} height={9} colour={color.accent} track={placeThemes.crossroads.surface} label={`${days} of ${next.days} days`} />
          <View testID="path-today" style={styles.today}>
            <View style={styles.line}>
              <AppText variant="noteTitle" accessibilityRole="header" style={styles.grow}>{`Today: ${PATH_RULES[path].action.replace(/^./, (first) => first.toLowerCase())}`}</AppText>
              <AppText variant="sheetRowStrong" tone="textSuccess">{todayNote}</AppText>
            </View>
            <AppText variant="stripLine" tone="textSecondary" style={styles.todayDetail}>{PATH_DETAIL[path]}</AppText>
          </View>
          {path === "loopkeeper" && view.unknownLoops ? (
            <AppText variant="stripLine" tone="textSecondary" style={styles.unknownLoops}>Some older adventures have no loop record, so their dates can’t count here.</AppText>
          ) : null}
          <PlaceRow testID="open-path-rewards" icon="gift" title="All rewards" height={63} onPress={() => router.push(`/goals/rewards/${path}`)} />
          <Rule />
          <View style={styles.pin}>
            <PinButton id={`${path}:${next.days}`} />
          </View>
        </View>
      )}
    </PlaceScreen>
  );
}

/** What counts towards a path's day, under its task (design/journeys 14, 65, 66). */
const PATH_DETAIL: Record<Path, string> = {
  loopkeeper: "Already held or protected ground counts.",
  pathfinder: "One new place or five revisits on the same day earn one credit.",
  wayfarer: PATH_RULES.wayfarer.rule,
};

/** Every step of one path, with the scene it unlocks listed beside its gear. */
export function PathRewardsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { path: raw } = useLocalSearchParams<{ path: string }>();
  const path = PATHS.find((item) => item === raw) ?? "loopkeeper";
  const view = economy.progression;
  const days = view?.days[path] ?? 0;
  const signature = SIGNATURES[path];
  const scene = BACKDROPS.find((id) => {
    const unlock = BACKDROP_UNLOCKS[id];
    return unlock.kind === "path" && unlock.path === path;
  });
  // Gear opens its signature set; emblems, titles and frames open Honors.
  const open = (kind: string) =>
    kind === "item" || kind === "palette" || kind === "entrance"
      ? () => router.push(`/profile/signature/${signature.item}`)
      : () => router.push({ pathname: "/profile/collection", params: { section: "honors" } });
  const state = (row: { state: string; days: number }) =>
    row.state === "earned" ? { label: "Owned", tone: "textSuccess" as const } : { label: `Day ${row.days}`, tone: "textAccent" as const };
  const art = (source: number) => <Image source={source} resizeMode="contain" style={[styles.rewardArt, pixelated]} accessibilityIgnoresInvertColors />;
  const value = (row: { state: string; days: number }) => (
    <AppText variant="headNote" tone={state(row).tone} style={styles.rewardState}>{state(row).label}</AppText>
  );
  // design/journeys 15: 82 pt rows, 44 pt art, Bold 16 names, Owned or the day each unlocks; the scene a path
  // unlocks follows its gear with an image icon.
  return (
    <PushedScreen title={`${PATH_NAMES[path]} rewards`} place="crossroads" testID="path-rewards-screen" onBack={() => router.back()}>
      {!view ? (
        <ProgressUnavailable what="these rewards" />
      ) : (
        <View style={styles.rewards}>
          {ladder(path, days).map((row) => (
            <View key={row.days}>
              <FlatRow testID={`step-${row.days}`} ruled small height={82} leading={art(stepIcon(path, row.kind) as number)} title={stepTitle(path, row.name)}
                accessibilityLabel={`${stepTitle(path, row.name)}, ${state(row).label}`} trailing={value(row)} onPress={open(row.kind)} />
              {row.kind === "item" && scene ? (
                <FlatRow testID={`step-scene-${scene}`} ruled small height={82} icon="image" iconSize={24} iconColor={color.accent} title={BACKDROP_NAMES[scene]}
                  accessibilityLabel={`${BACKDROP_NAMES[scene]}, ${state(row).label}`} trailing={value(row)}
                  onPress={() => router.push({ pathname: "/profile/customize", params: { section: "backdrops", backdrop: scene } })} />
              ) : null}
            </View>
          ))}
          <AppText variant="rowDetail" tone="textSecondary" style={styles.frameNote}>A new frame every 365 days.</AppText>
        </View>
      )}
    </PushedScreen>
  );
}

/** design/journeys G05: what the Triple compass needs, from the Trials help button. */
export function TrialRulesScreen() {
  const router = useRouter();
  const feats: { icon: IconName; title: string; detail: string }[] = [
    { icon: "walk", title: "Distance", detail: `Walk ${TRIAL_DISTANCE.walk / 1000} km, run ${TRIAL_DISTANCE.run / 1000} km or cycle ${TRIAL_DISTANCE.cycle / 1000} km.` },
    { icon: "compass", title: "Exploration", detail: "Earn 20 place credits." },
    { icon: "route", title: "Capture", detail: "Close one valid loop." },
  ];
  return (
    <PushedScreen title="What counts?" place="cave" testID="trial-rules-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/goals"))}>
      <View style={styles.countsBody}>
        <AppText variant="blockHeading" accessibilityRole="header" style={styles.countsTitle}>Triple compass</AppText>
        <View style={styles.countsLine}>
          <AppText variant="explanation" tone="textSecondary" style={styles.countsText}>
            Complete all three feats in a single confirmed adventure.
          </AppText>
        </View>
        <View style={styles.countsFeats} testID="trial-requirements">
          {feats.map((feat) => (
            <FlatRow key={feat.title} ruled small height={90} icon={feat.icon} iconSize={24} title={feat.title} detail={feat.detail} />
          ))}
        </View>
        <View style={styles.countsNotice}>
          <InfoNotice icon="award" minHeight={65} text="You can earn this crest once." />
        </View>
      </View>
    </PushedScreen>
  );
}

export function HowMasteryScreen() {
  const router = useRouter();
  // design/journeys 49: each path's symbol, name and rule, then how days count.
  return (
    <PushedScreen title="How mastery works" place="crossroads" testID="mastery-how-screen" onBack={() => router.back()}>
      <View style={styles.howList}>
        {PATHS.map((path) => (
          <View key={path} style={styles.howRow}>
            <Image source={SYMBOL_ICONS[path]} resizeMode="contain" style={[styles.howSymbol, pixelated]} accessibilityIgnoresInvertColors />
            <View style={styles.howText}>
              <AppText variant="blockHeading" accessibilityRole="header" style={styles.howName}>{PATH_NAMES[path]}</AppText>
              <View style={styles.howBox}>
                <AppText variant="howRule" tone="textSecondary">{PATH_RULES[path].rule}</AppText>
              </View>
            </View>
          </View>
        ))}
      </View>
      <Rule style={styles.howRule} />
      <AppText variant="blockHeading" accessibilityRole="header" style={styles.daysHead}>One day per path</AppText>
      <View style={styles.days}>
        <AppText variant="explanation" tone="textSecondary">
          Confirmed adventures add up by finish date. Days reset at midnight UTC. No streak required.
        </AppText>
      </View>
      <View style={styles.late}>
        <AppText variant="explanation" tone="textSecondary">Late syncs can add past days. Expired goals stay closed.</AppText>
      </View>
    </PushedScreen>
  );
}

export function TrialScreen() {
  const router = useRouter();
  return (
    <PlaceScreen testID="trial-screen" {...trialsCave} header={<PlaceNavHeader title="Trials" onBack={() => (router.canGoBack() ? router.back() : router.replace("/goals"))} />}>
      {(bottom) => <Trial bottom={bottom} />}
    </PlaceScreen>
  );
}

/** Today's adventures side by side, when together they moved paths but none met the trial alone. */
export function TrialResultScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const result = view ? comparison(view) : null;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/goals"));
  return (
    <PushedScreen title="Trial result" place="cave" testID="trial-result-screen" onBack={back}>
      {!view ? (
        <ProgressUnavailable what="this trial" />
      ) : !result ? (
        <>
          <AppText variant="body" tone="textSecondary">There’s nothing to compare today.</AppText>
          <Button label="Done" icon="check" onPress={back} />
        </>
      ) : (
        // design/journeys 16: the crest, what moved, why the trial isn't met, and today's adventures side by side.
        <View style={styles.resultBody}>
          <Image source={SYMBOL_ICONS.triple_compass} resizeMode="contain" style={[styles.resultCrest, pixelated]}
            accessible accessibilityRole="image" accessibilityLabel={`Triple compass. The paths advanced today: ${view.today.paths.map((p) => PATH_NAMES[p]).join(", ")}`} />
          <AppText variant="sheetTitle" align="center" accessibilityRole="header" style={styles.resultTitle}>{result.title}</AppText>
          <View style={styles.resultLine}>
            <AppText variant="explanation" tone="textSecondary" align="center">{result.body}</AppText>
          </View>
          <View testID="trial-walks" style={styles.walks}>
            {result.rows.map((row) => (
              <View key={row.key} style={styles.walk} accessible accessibilityLabel={`${row.title}, ${row.distance}, ${row.detail}`}>
                <View style={styles.walkArt}><ModeArt mode={row.mode} size={44} /></View>
                <View style={styles.walkText}>
                  <View style={styles.line}>
                    <AppText variant="historyTitle" numberOfLines={1} style={styles.grow}>{row.title}</AppText>
                    <AppText variant="headNote" tone="textSecondary">{row.distance}</AppText>
                  </View>
                  <View style={styles.walkDetail}>
                    {row.detail.split(" · ").map((part, i) => (
                      <View key={part} style={styles.walkPart}>
                        {i > 0 ? <View style={styles.metaRule} /> : null}
                        <AppText variant="rowNote" tone="textSecondary">{part}</AppText>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ))}
          </View>
          <View style={styles.resultAction}>
            <Button label="View mastery" onPress={() => router.push({ pathname: "/goals", params: { section: "mastery" } })} />
          </View>
        </View>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/journeys G05: the name at 147, the line centred in 186 to 253, 90 pt feats from 290, the notice at 612.
  countsBody: { marginTop: 36 },
  countsTitle: { lineHeight: 29, paddingHorizontal: 2 },
  countsLine: { marginTop: 10, minHeight: 67, justifyContent: "center", paddingHorizontal: 2 },
  countsText: { lineHeight: 18 },
  countsFeats: { marginTop: 37 },
  countsNotice: { marginTop: 52 },
  grow: { flex: 1, gap: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 14 },
  // design/places goals 20: arms of 117 pt every 133, from 18 under the switch; text 98 (or 88) in, 216 wide.
  section: { flexGrow: 1 },
  signs: { flexGrow: 1, paddingTop: 18, paddingHorizontal: 24 },
  nextSign: { marginTop: 16 },
  sign: { minHeight: 117, paddingTop: 13, paddingBottom: 14, paddingLeft: 98, paddingRight: 28 },
  signRight: { paddingLeft: 88, paddingRight: 38 },
  signAction: { marginTop: 1, marginBottom: 8 },
  signFoot: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 10, marginTop: 7 },
  signPrize: { position: "absolute", left: 26, top: 24, width: 63, height: 63 },
  signPrizeRight: { left: 14 },
  signPin: { position: "absolute", right: 24, top: 12 },
  // The player stands here: on a short phone the button comes under them instead of over them.
  playerSpace: { height: 104 },
  how: { marginTop: "auto", minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", alignSelf: "center", gap: 9 },
  howPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 24, backgroundColor: places.wood, minWidth: 200 },
  // 23, 24: the crest 120 pt on the altar, its light 240; the title at 436, its line 482, the feats 516, the action 678.
  unavailable: { paddingHorizontal: 24, paddingTop: 12 },
  trial: { flexGrow: 1, paddingHorizontal: 24 },
  altar: { position: "absolute", left: 0, right: 0, height: 240, alignItems: "center", justifyContent: "center" },
  light: { position: "absolute", width: 240, height: 240 },
  crest: { width: 120, height: 120 },
  trialLine: { marginTop: 7 },
  feats: { marginTop: 14, marginBottom: 10, gap: 7 },
  feat: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 26 },
  crestFigures: { flexDirection: "row", marginTop: 27 },
  crestFigure: { flex: 1, gap: 2 },
  once: { marginTop: 32 },
  trialAction: { marginTop: "auto", paddingTop: 13, gap: 12 },
  placeRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  // 22: "Preview" at 424, the prize 446, its track 482, today 508, All rewards 580, the pin 672.
  path: { flexGrow: 1, paddingHorizontal: 24 },
  stage: { marginHorizontal: -24 },
  prizeLine: { marginTop: 4, marginBottom: 10 },
  today: { marginTop: 18, marginBottom: 18 },
  todayDetail: { marginTop: 8 },
  unknownLoops: { marginTop: -10, marginBottom: 18 },
  pin: { marginTop: "auto", paddingTop: 14, gap: 12 },
  rewards: { marginTop: 17, marginHorizontal: -2 },
  rewardArt: { width: 44, height: 44, marginRight: 14 },
  rewardState: { marginRight: 8 },
  frameNote: { paddingTop: 28, paddingBottom: 14 },
  // design/journeys 49: rows every 130 pt from 138 (58 pt symbol, text 20 to its right), the rule at 533, "One day
  // per path" 557, its text 591 and the late-sync line 674.
  howList: { marginTop: 25 },
  howRow: { flexDirection: "row", alignItems: "flex-start", gap: 20, height: 130 },
  howSymbol: { width: 58, height: 58 },
  howText: { flex: 1, paddingRight: 3 },
  howName: { lineHeight: 30 },
  // Rules and notes sit centred in fixed boxes, as drawn (82 pt, the last note 56 pt).
  howBox: { height: 82, marginTop: 2, justifyContent: "center" },
  howRule: { marginTop: -5 },
  daysHead: { marginTop: 13, lineHeight: 29, marginLeft: 2 },
  days: { height: 82, marginTop: -5, marginLeft: 2, justifyContent: "center" },
  late: { height: 56, marginTop: -9, marginLeft: 2, justifyContent: "center" },
  // design/journeys 16: the crest at 141 (106 pt), the title 276, the line 324 (60 pt), rows of 86 from 426, the
  // action at 665.
  resultBody: { flexGrow: 1 },
  resultCrest: { width: 106, height: 106, alignSelf: "center", marginTop: 30 },
  resultTitle: { marginTop: 29, lineHeight: 41 },
  resultLine: { height: 60, marginTop: 7, justifyContent: "center" },
  walks: { marginTop: 42 },
  walk: { flexDirection: "row", alignItems: "flex-start", height: 86 },
  walkArt: { marginTop: 21 },
  walkText: { flex: 1, marginLeft: 14, paddingTop: 20, height: 86, borderBottomWidth: 1, borderBottomColor: placeThemes.cave.separator },
  walkDetail: { flexDirection: "row", alignItems: "center", marginTop: 1 },
  walkPart: { flexDirection: "row", alignItems: "center" },
  metaRule: { width: 1, height: 13, marginHorizontal: 10.5, backgroundColor: placeThemes.cave.textSecondary, opacity: 0.52 },
  resultAction: { marginTop: "auto", marginBottom: 5 },
});
