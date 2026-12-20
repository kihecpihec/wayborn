// Mastery paths and Compass Trials (design/simplicity 03, 04, 14 to 16, 49, 55, 58, 65 to 67, 71).
// Days, ownership and the pin are the server's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { useRecording } from "../WalkSession";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BACKDROP_STILLS, ENTRANCE_ICONS, FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import {
  AppText, Button, Figures, FlatRow, HeaderIconButton, Icon, InfoNotice, LandscapeHero, ModeArt, type IconName, ProgressTrack, Rule, TextAction, color, confirmAction, haptics,
} from "../ui";
import { comparison, entranceLead, kilometres, ladder, nextStep, objective, pathProgress, type Objective } from "./model";
import { ProgressUnavailable } from "./states";
import { BACKDROP_NAMES, BACKDROP_UNLOCKS, BACKDROPS, PATHS, PATH_NAMES, PATH_RULES, SIGNATURES, TRIAL_DISTANCE, type Path } from "./rules";
import type { Crest } from "./types";

const TRIAL = "trial:triple_compass";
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
      <Button label={pinned ? "Remove pin" : "Pin objective"} variant={pinned ? "secondary" : "primary"} icon="pin"
        loading={pin.busy} onPress={() => void pin.change(pinned ? null : id)} />
      {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
    </>
  );
}

/** Where a pinned objective opens. */
export const objectiveRoute = (item: Objective): `/goals/mastery/${Path}` | "/goals/trial" => (item.path ? `/goals/mastery/${item.path}` : "/goals/trial");
export const objectiveIcon = (item: Objective) => (item.path ? stepIcon(item.path, item.max === 20 ? "item" : item.max === 50 ? "palette" : "emblem") : SYMBOL_ICONS.triple_compass);

const PATH_TONE: Record<Path, "gold" | "green" | "info"> = { loopkeeper: "gold", pathfinder: "green", wayfarer: "info" };

/** The Mastery segment of Goals (design/journeys 03, 55, 58): a card per path with its next prize, then how days count. */
export function MasterySection() {
  const router = useRouter();
  const economy = useEconomy();
  const recording = useRecording();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your mastery paths" />;
  return (
    <View testID="mastery-section" style={styles.paths}>
      {PATHS.map((path, index) => {
        const days = view.days[path];
        const next = nextStep(path, days);
        const prize = stepTitle(path, next.name);
        const open = () => {
          haptics.selection();
          router.push(`/goals/mastery/${path}`);
        };
        const label = `${PATH_NAMES[path]}. ${PATH_RULES[path].action}. ${dayCount(days, next.days)}, next ${prize}`;
        // While an adventure records the cards are compact: confirmed values only (58).
        return (
          <Pressable key={path} testID={`path-${path}`} accessibilityRole="button" accessibilityLabel={label} onPress={open}
            style={({ pressed }) => [styles.pathCard, recording && styles.pathCardCompact, index > 0 && (recording ? styles.nextCompact : styles.nextCard), pressed && styles.pressed]}>
            <Image source={stepIcon(path, next.kind)} resizeMode="contain" style={[styles.pathArt, pixelated]} accessibilityIgnoresInvertColors />
            <View style={styles.pathChevron}>
              <Icon name="chevronRight" size={18} color={color.textSecondary} />
            </View>
            <AppText variant="pathName" numberOfLines={1} style={styles.pathName}>{PATH_NAMES[path]}</AppText>
            <AppText variant="pathRule" tone="textSecondary" numberOfLines={1} style={styles.pathRule}>{PATH_RULES[path].action}</AppText>
            {recording ? null : (
              <View style={styles.pathPrize}>
                <AppText variant="pathPrize" numberOfLines={1} style={styles.grow}>{prize}</AppText>
                <AppText variant="pathPrize" tone="textAccent">{dayCount(days, next.days)}</AppText>
              </View>
            )}
            <View style={recording ? styles.pathTrackCompact : styles.pathCardTrack}>
              <ProgressTrack value={days} max={next.days} tone={PATH_TONE[path]} height={7} label={`${PATH_NAMES[path]}, ${days} of ${next.days} days`} />
            </View>
          </Pressable>
        );
      })}
      {recording ? (
        <AppText variant="explanation" tone="textSecondary" align="center" testID="mastery-recording" style={styles.recordingNote}>
          Progress updates after confirmation.
        </AppText>
      ) : (
        <View style={styles.howLink}>
          <TextAction testID="open-mastery-how" label="How mastery works" tone="textInfo" onPress={() => router.push("/goals/mastery-how")} />
        </View>
      )}
    </View>
  );
}

const pixelated = { imageRendering: "pixelated" } as object;

/**
 * Triple compass (design/journeys 04, 67): the crest in the Hollow landscape, then the checklist until it is earned,
 * or what that one adventure did. Trials and /goals/trial share it. `details` shows what counts (the help button).
 */
function Trial() {
  const router = useRouter();
  const economy = useEconomy();
  const pin = usePin();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="Compass Trials" />;
  const earned = view.honors.includes(TRIAL);
  const crest: Crest | null = earned ? (view.crest ?? null) : null;
  const places = crest ? crest.newPlaces + Math.floor(crest.revisits / 5) : 0;
  const feats: { icon: IconName; title: string }[] = [
    { icon: "walk", title: `Walk ${TRIAL_DISTANCE.walk / 1000} km, run ${TRIAL_DISTANCE.run / 1000} km or cycle ${TRIAL_DISTANCE.cycle / 1000} km` },
    { icon: "compass", title: "Explore 20 places" },
    { icon: "route", title: "Close one valid loop" },
  ];
  return (
    <View style={styles.trialBody}>
      <LandscapeHero source={BACKDROP_STILLS.hollow} height={206} fadeTop={78.3} fadeBottom={103}>
        <View style={styles.crest} accessible accessibilityRole="image" accessibilityLabel="Triple compass crest">
          <Image source={SYMBOL_ICONS.triple_compass} resizeMode="contain" style={[styles.crestArt, pixelated]} accessibilityIgnoresInvertColors />
        </View>
      </LandscapeHero>
      <AppText variant="goalDetailTitle" align="center" accessibilityRole="header" style={styles.trialTitle}>Triple compass</AppText>
      {earned ? (
        <>
          <AppText variant="explanation" tone="textSuccess" align="center" style={styles.trialLine} testID="trial-earned">Crest earned</AppText>
          {crest ? (
            <View style={styles.crestFigures}>
              <Figures testID="trial-requirements" items={[
                { value: kilometres(crest.distanceM), label: crest.mode === "walk" ? "Walk" : crest.mode === "run" ? "Run" : "Cycle" },
                { value: String(places), label: places === 1 ? "Place" : "Places" },
                { value: "1", label: "Valid loop" },
              ]} />
            </View>
          ) : null}
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.once}>You can earn this crest once.</AppText>
          <View style={[styles.trialAction, styles.earnedAction]}>
            <Button label="View collection" icon="award" onPress={() => router.push({ pathname: "/profile/collection", params: { section: "honors" } })} />
            {pin.current === TRIAL ? <Button variant="secondary" label="Remove pin" icon="pin" loading={pin.busy} onPress={() => void pin.change(null)} /> : null}
            {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
          </View>
        </>
      ) : (
        <>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.trialLine}>Complete all three in one adventure.</AppText>
          <View style={styles.feats} testID="trial-requirements">
            {feats.map((feat) => (
              <View key={feat.title} style={styles.feat}>
                <Icon name={feat.icon} size={20} color={color.info} />
                <AppText variant="rowTitle" style={styles.grow}>{feat.title}</AppText>
              </View>
            ))}
          </View>
          {comparison(view) ? (
            <View style={styles.trialResult}>
              <FlatRow testID="open-trial-result" icon="calendar" ruled title="Today’s result" onPress={() => router.push("/goals/trial-result")} />
            </View>
          ) : null}
          <View style={styles.trialAction}>
            <PinButton id={TRIAL} />
          </View>
        </>
      )}
    </View>
  );
}

/** The Trials segment of Goals. */
export function TrialsSection() {
  return (
    <View testID="trials-section" style={styles.trials}>
      <Trial />
    </View>
  );
}

export function PathScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { path: raw } = useLocalSearchParams<{ path: string }>();
  const path = PATHS.find((item) => item === raw) ?? "loopkeeper";
  const view = economy.progression;
  const signature = SIGNATURES[path];
  const [replay, setReplay] = useState(0);
  const days = view?.days[path] ?? 0;
  const next = nextStep(path, days);
  const preview = { ...economy.look, [signature.slot.toLowerCase()]: signature.item };
  const today = view ? pathProgress(path, view.today) : null;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/goals"));
  const todayNote = !today ? ""
    : today.done ? "Done"
      : path === "wayfarer" ? `${(Math.floor(today.value / 100) / 10).toString()} / ${today.target / 1000} km` : `${today.value} / ${today.target}`;

  // design/journeys 14, 65, 66: the prize previewed on the player, its days, today's task, All rewards, the pin.
  return (
    <PushedScreen title={PATH_NAMES[path]} testID="path-screen" onBack={back}
      accessory={<HeaderIconButton icon="help" accessibilityLabel="How mastery works" testID="path-help" onPress={() => router.push("/goals/mastery-how")} />}>
      {!view || !today ? (
        <ProgressUnavailable what="this path" />
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Play the preview motion" onPress={() => setReplay((n) => n + 1)} style={styles.stage}>
            <SceneShowcase look={preview} backdrop={economy.backdrop} entrance={entranceLead(preview, view.appearance, signature.item)} replay={replay} />
          </Pressable>
          <AppText variant="setupStep" tone="textInfo" style={styles.previewKicker}>PREVIEW</AppText>
          <View style={[styles.line, styles.prizeLine]}>
            <AppText variant="blockHeading" accessibilityRole="header" style={[styles.grow, styles.headLine]}>{stepTitle(path, next.name)}</AppText>
            <AppText variant="headNote" tone="textAccent">{dayCount(days, next.days)}</AppText>
          </View>
          <View style={styles.pathTrack}>
            <ProgressTrack value={days} max={next.days} height={7} label={`${days} of ${next.days} days`} />
          </View>
          <View style={styles.today} testID="path-today">
            <View style={styles.line}>
              <AppText variant="blockHeading" accessibilityRole="header" style={[styles.grow, styles.headLine]}>Today</AppText>
              <AppText variant="headNote" tone="textSuccess">{todayNote}</AppText>
            </View>
            <AppText variant="ruleTitle" style={styles.todayAction}>{PATH_RULES[path].action}</AppText>
            <View style={styles.todayDetail}>
              <AppText variant="explanation" tone="textSecondary">{PATH_DETAIL[path]}</AppText>
            </View>
          </View>
          {path === "loopkeeper" && view.unknownLoops ? (
            <AppText variant="caption" tone="textTertiary">Some older adventures have no loop record, so their dates can’t count here.</AppText>
          ) : null}
          <View style={styles.rewardsLink}>
            <FlatRow testID="open-path-rewards" icon="gift" ruled title="All rewards" onPress={() => router.push(`/goals/rewards/${path}`)} />
          </View>
          <View style={styles.pin}>
            <PinButton id={`${path}:${next.days}`} />
          </View>
        </>
      )}
    </PushedScreen>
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
    <PushedScreen title={`${PATH_NAMES[path]} rewards`} testID="path-rewards-screen" onBack={() => router.back()}>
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
    <PushedScreen title="What counts?" testID="trial-rules-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/goals"))}>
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
    <PushedScreen title="How mastery works" testID="mastery-how-screen" onBack={() => router.back()}>
      <View style={styles.howList}>
        {PATHS.map((path, index) => (
          <View key={path} style={[styles.how, index > 0 && styles.nextHow]}>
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
    <PushedScreen title="Trials" testID="trial-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/goals"))}>
      <Trial />
    </PushedScreen>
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
    <PushedScreen title="Trial result" testID="trial-result-screen" onBack={back}>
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
  // design/journeys 03: 150 pt cards 14 apart, 29 under the switch; art at 9,13, the name at 89,15, the rule at 89,46,
  // the prize line at 86, the track at 121. While recording (58) they are 111 pt, 12 apart, the track at 84.
  paths: { marginTop: 15, marginHorizontal: -2 },
  pathCard: { height: 150, borderRadius: 18, backgroundColor: color.surfaceRaised, paddingHorizontal: 18 },
  pathCardCompact: { height: 111 },
  nextCard: { marginTop: 14 },
  nextCompact: { marginTop: 12 },
  pathArt: { position: "absolute", left: 9, top: 13, width: 70, height: 70 },
  pathChevron: { position: "absolute", right: 16, top: 21 },
  pathName: { marginTop: 15, marginLeft: 71, marginRight: 40, lineHeight: 27 },
  pathRule: { marginTop: 4, marginLeft: 71, lineHeight: 22 },
  pathPrize: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, marginLeft: 1, lineHeight: 22 },
  pathCardTrack: { marginTop: 13 },
  pathTrackCompact: { marginTop: 16 },
  pressed: { opacity: 0.82 },
  howLink: { marginTop: 23, alignItems: "center" },
  recordingNote: { marginTop: 19, lineHeight: 52 },
  symbol: { width: 44, height: 44 },
  // design/journeys 04, 67: the landscape at 165 (8 under the switch), the crest 55 into it, the title at 374, its
  // line 419, feats every 40 from 458, Today's result 586 and the pin at 670; earned: figures 481, "once" 571.
  trials: { flexGrow: 1 },
  trialBody: { flexGrow: 1, marginTop: -2 },
  crest: { position: "absolute", left: 0, right: 0, top: 55, alignItems: "center" },
  crestArt: { width: 114, height: 114 },
  trialTitle: { marginTop: 3 },
  trialLine: { marginTop: 1, lineHeight: 32 },
  feats: { marginTop: 7 },
  feat: { flexDirection: "row", alignItems: "center", gap: 14, height: 40, paddingLeft: 4 },
  trialResult: { marginTop: 8, marginHorizontal: -2 },
  trialAction: { marginTop: "auto", gap: 12 },
  earnedAction: { marginBottom: 5 },
  crestFigures: { marginTop: 30, marginHorizontal: -4 },
  once: { marginTop: 23, lineHeight: 45 },
  // design/journeys 14: the scene at 114, PREVIEW 350, the prize 373, its track 417, Today 452, the task 486, what
  // counts 520 (65 pt, so All rewards stays at 595), the pin at 670.
  // PushedScreen adds 10 between its children; the margins below are what remains.
  stage: { marginTop: 3 },
  previewKicker: { marginTop: 7, marginLeft: 3 },
  prizeLine: { marginTop: -5 },
  headLine: { lineHeight: 29 },
  pathTrack: { marginTop: 5 },
  today: { marginTop: 18 },
  todayAction: { marginTop: 5 },
  todayDetail: { marginTop: 5, height: 65, justifyContent: "center" },
  rewardsLink: { marginHorizontal: -2 },
  pin: { marginTop: 9, gap: 12 },
  rewards: { marginTop: 17, marginHorizontal: -2 },
  rewardArt: { width: 44, height: 44, marginRight: 14 },
  rewardState: { marginRight: 8 },
  frameNote: { paddingTop: 28, paddingBottom: 14 },
  // design/journeys 49: rows every 130 pt from 138 (58 pt symbol, text 20 to its right), the rule at 533, "One day
  // per path" 557, its text 591 and the late-sync line 674.
  howList: { marginTop: 25 },
  how: { flexDirection: "row", alignItems: "flex-start", gap: 20, height: 130 },
  nextHow: {},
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
  walkText: { flex: 1, marginLeft: 14, paddingTop: 20, height: 86, borderBottomWidth: 1, borderBottomColor: color.separator },
  walkDetail: { flexDirection: "row", alignItems: "center", marginTop: 1 },
  walkPart: { flexDirection: "row", alignItems: "center" },
  metaRule: { width: 1, height: 13, marginHorizontal: 10.5, backgroundColor: color.textSecondary, opacity: 0.52 },
  resultAction: { marginTop: "auto", marginBottom: 5 },
});
