// Mastery paths and Compass Trials (design/simplicity 03, 04, 14 to 16, 49, 55, 58, 65 to 67, 71).
// Days, ownership and the pin are the server's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { goalIcon } from "../economy/goalIcons";
import { useRecording } from "../WalkSession";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BACKDROP_STILLS, ENTRANCE_ICONS, FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import {
  AppText, BlockHead, Button, Capsule, Figures, FlatRow, GlassRoundButton, Icon, ProgressTrack, Rule, TextAction, color, confirmAction, haptics,
} from "../ui";
import { comparison, entranceLead, kilometres, ladder, nextStep, objective, pathProgress, type Objective } from "./model";
import { Actions } from "./parts";
import { ProgressUnavailable } from "./states";
import { BACKDROP_NAMES, BACKDROP_UNLOCKS, BACKDROPS, PATHS, PATH_NAMES, PATH_RULES, SIGNATURES, TRIAL_DISTANCE, type Path } from "./rules";
import type { Crest } from "./types";

const TRIAL = "trial:triple_compass";
const stepIcon = (path: Path, kind: string) =>
  kind === "item" ? itemIcon(SIGNATURES[path].item)
    : kind === "palette" ? itemIcon(SIGNATURES[path].palette)
      : kind === "entrance" ? ENTRANCE_ICONS[path]
        : kind === "frame" ? FRAME_ART[path]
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
      <Button label={pinned ? "Remove pin" : "Pin objective"} variant={pinned ? "secondary" : "primary"} icon={pinned ? undefined : "pin"}
        loading={pin.busy} onPress={() => void pin.change(pinned ? null : id)} />
      {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
    </>
  );
}

/** Where a pinned objective opens. */
export const objectiveRoute = (item: Objective): `/goals/mastery/${Path}` | "/goals/trial" => (item.path ? `/goals/mastery/${item.path}` : "/goals/trial");
export const objectiveIcon = (item: Objective) => (item.path ? stepIcon(item.path, item.max === 20 ? "item" : item.max === 50 ? "palette" : "emblem") : SYMBOL_ICONS.triple_compass);

/** The Mastery segment of Goals: the three paths, their next prize, and how days are counted. */
export function MasterySection() {
  const router = useRouter();
  const economy = useEconomy();
  const recording = useRecording();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your mastery paths" />;
  return (
    <View testID="mastery-section">
      {PATHS.map((path, index) => {
        const days = view.days[path];
        const next = nextStep(path, days);
        const prize = stepTitle(path, next.name);
        const open = () => {
          haptics.selection();
          router.push(`/goals/mastery/${path}`);
        };
        const label = `${PATH_NAMES[path]}. ${PATH_RULES[path].action}. ${dayCount(days, next.days)}, next ${prize}`;
        const bar = <ProgressTrack value={days} max={next.days} label={`${PATH_NAMES[path]}, ${days} of ${next.days} days`} />;
        // While an adventure records the rows are compact: confirmed values only.
        if (recording)
          return (
            <Pressable key={path} testID={`path-${path}`} accessibilityRole="button" accessibilityLabel={label} onPress={open}
              style={[styles.compact, index === 0 && styles.compactFirst]}>
              <Image source={SYMBOL_ICONS[path]} resizeMode="contain" style={styles.compactArt} accessibilityIgnoresInvertColors />
              <View style={styles.compactText}>
                <AppText variant="listTitle">{PATH_NAMES[path]}</AppText>
                <AppText variant="rowDetail" tone="textSecondary">{PATH_RULES[path].action}</AppText>
                <View style={styles.compactBar}>{bar}</View>
              </View>
              <View style={styles.compactChevron}>
                <Icon name="chevronRight" size={18} color={color.textSecondary} />
              </View>
            </Pressable>
          );
        return (
          <View key={path}>
            {index ? <Rule /> : null}
            <Pressable testID={`path-${path}`} accessibilityRole="button" accessibilityLabel={label} onPress={open}
              style={[styles.path, index === 0 && styles.pathFirst]}>
              <View style={styles.line}>
                <AppText variant="figure" style={styles.grow}>{PATH_NAMES[path]}</AppText>
                <Icon name="chevronRight" size={20} color={color.textSecondary} />
              </View>
              <View style={styles.pathLine}>
                <View style={styles.pathText}>
                  <AppText variant="fieldValue" tone="textSecondary">{PATH_RULES[path].action}</AppText>
                  {bar}
                  <View style={styles.pathPrize}>
                    <AppText variant="link" tone="textAccent" style={styles.pathDays}>{dayCount(days, next.days)}</AppText>
                    <AppText variant="rowDetail" tone="textSecondary" style={styles.grow}>{prize}</AppText>
                  </View>
                </View>
                <Image source={stepIcon(path, next.kind)} resizeMode="contain" style={styles.prize} accessibilityIgnoresInvertColors />
              </View>
            </Pressable>
          </View>
        );
      })}
      {recording ? (
        <AppText variant="rowValue" tone="textSecondary" testID="mastery-recording" style={styles.recordingNote}>
          Progress updates after confirmation.
        </AppText>
      ) : null}
      <View style={!recording && styles.howRow}>
        <FlatRow testID="open-mastery-how" icon="help" title="How mastery works" onPress={() => router.push("/goals/mastery-how")} />
      </View>
    </View>
  );
}

/** Triple compass: the checklist until it is earned, then what that one adventure did. Trials and /goals/trial share it. */
function Trial() {
  const router = useRouter();
  const economy = useEconomy();
  const pin = usePin();
  const [details, setDetails] = useState(false);
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="Compass Trials" />;
  const earned = view.honors.includes(TRIAL);
  const crest: Crest | null = earned ? (view.crest ?? null) : null;
  const places = crest ? crest.newPlaces + Math.floor(crest.revisits / 5) : 0;
  const feats = [
    { icon: goalIcon("boot"), title: `Walk ${TRIAL_DISTANCE.walk / 1000} km, run ${TRIAL_DISTANCE.run / 1000} km or cycle ${TRIAL_DISTANCE.cycle / 1000} km` },
    { icon: goalIcon("compass"), title: "Visit 20 places" },
    { icon: goalIcon("loop"), title: "Close one valid loop" },
  ];
  return (
    <>
      <SceneShowcase look={economy.look} backdrop={economy.backdrop} wearer={false} dim={false} still>
        <View style={styles.crest} accessible accessibilityRole="image" accessibilityLabel="Triple compass crest">
          <Image source={SYMBOL_ICONS.triple_compass} resizeMode="contain" style={styles.crestArt} accessibilityIgnoresInvertColors />
        </View>
      </SceneShowcase>
      {earned ? (
        <>
          <View style={[styles.line, styles.earnedLine]} testID="trial-earned">
            <AppText variant="profileLevel" accessibilityRole="header" style={styles.grow}>Triple compass</AppText>
            <AppText variant="listTitle" tone="textSuccess">Earned</AppText>
          </View>
          {crest ? (
            <View style={styles.crestFigures}>
              <Figures testID="trial-requirements" items={[
                { value: kilometres(crest.distanceM), label: crest.mode === "walk" ? "Walk" : crest.mode === "run" ? "Run" : "Cycle" },
                { value: String(places), label: places === 1 ? "Place" : "Places" },
                { value: "1", label: "Valid loop" },
              ]} />
            </View>
          ) : null}
          <AppText variant="link" tone="textSecondary" align="center" style={styles.once}>You can earn this crest once.</AppText>
          <Actions>
            <Button label="View collection" icon="backpack" onPress={() => router.push("/profile/collection")} />
            {pin.current === TRIAL ? <Button variant="secondary" label="Remove pin" loading={pin.busy} onPress={() => void pin.change(null)} /> : null}
            {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
          </Actions>
        </>
      ) : (
        <>
          <View style={styles.trialHead}>
            <AppText variant="subheading" accessibilityRole="header">Triple compass</AppText>
            <AppText variant="body" tone="textSecondary">One confirmed adventure</AppText>
          </View>
          <View style={styles.feats} testID="trial-requirements">
            {feats.map((feat) => (
              <View key={feat.title} style={styles.feat}>
                <Image source={feat.icon} resizeMode="contain" style={styles.featArt} accessibilityIgnoresInvertColors />
                <AppText variant="cardTitle" style={styles.grow}>{feat.title}</AppText>
              </View>
            ))}
          </View>
          <View style={styles.links}>
            {comparison(view) ? (
              <TextAction testID="open-trial-result" label="Today’s result" onPress={() => router.push("/goals/trial-result")} />
            ) : <View />}
            <TextAction label="What counts?" onPress={() => setDetails((value) => !value)} />
          </View>
          {details ? (
            <AppText variant="body" tone="textSecondary" testID="trial-details">
              All three must come from the same adventure. A new place counts once and five revisits count as one. Ground you already hold counts for the loop. There’s no time limit, and pinning is private.
            </AppText>
          ) : null}
          <Actions>
            <PinButton id={TRIAL} />
          </Actions>
        </>
      )}
    </>
  );
}

/** The Trials segment of Goals. */
export function TrialsSection() {
  return (
    <View style={styles.trial} testID="trials-section">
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

  return (
    <PushedScreen title={PATH_NAMES[path]} testID="path-screen" onBack={back}
      accessory={<GlassRoundButton icon="help" accessibilityLabel="How mastery works" testID="path-help" onPress={() => router.push("/goals/mastery-how")} />}>
      {!view || !today ? (
        <ProgressUnavailable what="this path" />
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Play the preview motion" onPress={() => setReplay((n) => n + 1)} style={styles.stage}>
            <SceneShowcase look={preview} backdrop={economy.backdrop} entrance={entranceLead(preview, view.appearance, signature.item)} replay={replay}>
              <Capsule tone="accent" label="Preview" style={styles.chip} />
            </SceneShowcase>
          </Pressable>
          <View style={[styles.line, styles.prizeLine]}>
            <AppText variant="figure" accessibilityRole="header" style={styles.grow}>{stepTitle(path, next.name)}</AppText>
            <AppText variant="pairValue" tone="textAccent">{dayCount(days, next.days)}</AppText>
          </View>
          <View style={styles.pathTrack}>
            <ProgressTrack value={days} max={next.days} label={`${days} of ${next.days} days`} />
          </View>
          <View style={[styles.today, path !== "loopkeeper" && styles.todayPlain]} testID="path-today">
            <BlockHead title="Today" note={todayNote} noteTone={today.done ? "textSuccess" : "textSecondary"} />
            {path === "loopkeeper" ? (
              <>
                <AppText variant="blockHeading" style={styles.todayAction}>{PATH_RULES.loopkeeper.action}</AppText>
                <AppText variant="body" tone="textSecondary">Already held or protected ground counts.</AppText>
              </>
            ) : (
              <AppText variant="paragraph" tone="textSecondary" style={styles.plainAction}>
                {path === "pathfinder" ? "1 new place or 5 revisits per credit" : PATH_RULES.wayfarer.rule}
              </AppText>
            )}
          </View>
          {path === "loopkeeper" && view.unknownLoops ? (
            <AppText variant="caption" tone="textTertiary">Some older adventures have no loop record, so their dates can’t count here.</AppText>
          ) : null}
          <View style={path === "loopkeeper" && styles.rewardsLink}>
            {path === "loopkeeper" ? <Rule style={styles.rewardsRule} /> : null}
            <FlatRow testID="open-path-rewards" icon="gift" title="All rewards" onPress={() => router.push(`/goals/rewards/${path}`)} />
          </View>
          <Actions>
            <PinButton id={`${path}:${next.days}`} />
          </Actions>
        </>
      )}
    </PushedScreen>
  );
}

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
  const open = (kind: string) =>
    kind === "item" || kind === "palette" || kind === "entrance"
      ? () => router.push(`/profile/signature/${signature.item}`)
      : undefined;
  const state = (row: { days: number; state: string }) =>
    row.state === "earned" ? { value: "Owned", valueTone: "textSuccess" as const }
      : row.state === "next" ? { value: `Day ${row.days}`, valueTone: "textAccent" as const }
        : { value: `${row.days} days`, valueTone: "textSecondary" as const };
  const art = (source: number) => <Image source={source} resizeMode="contain" style={styles.rewardArt} accessibilityIgnoresInvertColors />;
  return (
    <PushedScreen title={`${PATH_NAMES[path]} rewards`} testID="path-rewards-screen" onBack={() => router.back()}>
      {!view ? (
        <ProgressUnavailable what="these rewards" />
      ) : (
        <View>
          {ladder(path, days).map((row) => (
            <View key={row.days}>
              <FlatRow testID={`step-${row.days}`} leading={art(stepIcon(path, row.kind) as number)} title={stepTitle(path, row.name)}
                {...state(row)} onPress={open(row.kind)} chevron={false} height={60} small />
              {row.kind === "item" && scene ? (
                <FlatRow testID={`step-scene-${scene}`} leading={art(BACKDROP_STILLS[scene] as number)} title={BACKDROP_NAMES[scene]}
                  {...state(row)} onPress={() => router.push({ pathname: "/profile/customize", params: { section: "backdrops", backdrop: scene } })} chevron={false} height={60} small />
              ) : null}
            </View>
          ))}
          <AppText variant="rowDetail" tone="textSecondary" style={styles.frameNote}>A new frame every 365 days.</AppText>
        </View>
      )}
    </PushedScreen>
  );
}

export function HowMasteryScreen() {
  const router = useRouter();
  const economy = useEconomy();
  /** Midnight UTC of the server's day, on this device's clock. */
  const midnight = new Date((economy.progression?.today.day ?? 0) * 86_400_000).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return (
    <PushedScreen title="How mastery works" testID="mastery-how-screen" onBack={() => router.back()}>
      {PATHS.map((path, index) => (
        <View key={path} style={[styles.how, index === 0 && styles.firstHow]}>
          <Image source={SYMBOL_ICONS[path]} resizeMode="contain" style={styles.howSymbol} accessibilityIgnoresInvertColors />
          <View style={styles.howText}>
            <AppText variant="blockHeading" tone="textAccent" accessibilityRole="header">{PATH_NAMES[path]}</AppText>
            <AppText variant="rowValue" tone="textSecondary">{PATH_RULES[path].rule}</AppText>
          </View>
        </View>
      ))}
      <Rule style={styles.howRule} />
      <AppText variant="blockHeading" accessibilityRole="header">One day per path</AppText>
      <AppText variant="rowValue" tone="textSecondary" style={styles.days}>
        {`Confirmed adventures add up by finish date. Days reset at midnight UTC (${midnight} here today). No streak required.`}
      </AppText>
      <AppText variant="rowValue" tone="textSecondary" style={styles.late}>Late syncs can add past days. Expired goals stay closed.</AppText>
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
        <>
          <View style={styles.emblems} accessible accessibilityRole="image" accessibilityLabel="The paths advanced today">
            {view.today.paths.map((path) => <Image key={path} source={SYMBOL_ICONS[path]} resizeMode="contain" style={styles.emblem} accessibilityIgnoresInvertColors />)}
          </View>
          <AppText variant="sheetTitle" tone="textAccent" align="center" accessibilityRole="header" style={styles.resultTitle}>{result.title}</AppText>
          <AppText variant="cardTitle" tone="textSecondary" align="center" style={styles.resultBody}>{result.body}</AppText>
          <Rule style={styles.resultRule} />
          <View testID="trial-walks" style={styles.walks}>
            {result.rows.map((row) => (
              <View key={row.key} style={styles.walk} accessible accessibilityLabel={`${row.title}, ${row.distance}, ${row.detail}`}>
                <Icon name={row.mode} size={20} color={color.textSecondary} />
                <View style={styles.walkText}>
                  <View style={styles.line}>
                    <AppText variant="cardTitle" style={styles.grow}>{row.title}</AppText>
                    <AppText variant="listTitle">{row.distance}</AppText>
                  </View>
                  <AppText variant="rowValue" tone="textSecondary">{row.detail}</AppText>
                </View>
              </View>
            ))}
          </View>
          <Actions>
            <Button variant="secondary" label="View mastery" onPress={() => router.push({ pathname: "/goals", params: { section: "mastery" } })} />
          </Actions>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 14 },
  path: { gap: 6, paddingTop: 18, paddingBottom: 27 },
  pathFirst: { paddingTop: 31 },
  pathLine: { flexDirection: "row", alignItems: "flex-start", gap: 20 },
  pathText: { flex: 1, gap: 12 },
  pathPrize: { flexDirection: "row", alignItems: "center", gap: 14 },
  pathDays: { minWidth: 92 },
  prize: { width: 68, height: 68, marginRight: 17, marginTop: -6 },
  howRow: { marginTop: 31 },
  compact: { flexDirection: "row", alignItems: "flex-start", gap: 13, minHeight: 124 },
  compactFirst: { marginTop: 42 },
  compactArt: { width: 50, height: 50, marginLeft: -3 },
  compactText: { flex: 1, gap: 3 },
  compactChevron: { marginTop: 13 },
  compactBar: { marginTop: 23 },
  recordingNote: { paddingVertical: 14 },
  symbol: { width: 44, height: 44 },
  trial: { gap: 16, flexGrow: 1, marginTop: 11 },
  crest: { position: "absolute", left: 0, right: 0, top: "17%", height: "62%", alignItems: "center" },
  crestArt: { width: "39%", height: "100%" },
  trialHead: { gap: 5, marginTop: 3 },
  earnedLine: { marginTop: 17 },
  crestFigures: { marginTop: 32 },
  once: { marginTop: 31 },
  feats: { gap: 9 },
  feat: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 39 },
  featArt: { width: 39, height: 39, marginLeft: -2 },
  links: { flexDirection: "row", justifyContent: "space-between" },
  chip: { position: "absolute", left: 12, top: 12 },
  // Spacing from the approved frames 14, 65 and 66.
  stage: { marginTop: 9 },
  prizeLine: { marginTop: 14 },
  pathTrack: { marginTop: 11 },
  today: { gap: 8, marginTop: 20 },
  // Without a rule, "All rewards" keeps its place whether the rule is one line or two.
  todayPlain: { minHeight: 106 },
  todayAction: { marginTop: 2 },
  plainAction: { marginTop: 10 },
  rewardsLink: { marginTop: 16 },
  rewardsRule: { marginBottom: 8 },
  rewardArt: { width: 48, height: 48, marginHorizontal: -4 },
  frameNote: { paddingTop: 28, paddingBottom: 14 },
  // Spacing from the approved frame 49.
  how: { flexDirection: "row", alignItems: "flex-start", gap: 16, minHeight: 102 },
  firstHow: { marginTop: 24 },
  howRule: { marginTop: 8, marginBottom: 21 },
  howSymbol: { width: 49, height: 49, marginTop: 2, marginHorizontal: -3 },
  howText: { flex: 1, gap: 9 },
  days: { marginTop: 7 },
  late: { marginTop: 29 },
  emblems: { flexDirection: "row", justifyContent: "center", gap: 14, marginTop: 25 },
  emblem: { width: 86, height: 86 },
  resultTitle: { marginTop: 12 },
  resultBody: { marginTop: 14 },
  resultRule: { marginTop: 37 },
  walks: { marginTop: 34 },
  walk: { flexDirection: "row", alignItems: "flex-start", gap: 9, minHeight: 83 },
  walkText: { flex: 1, gap: 5 },
});
