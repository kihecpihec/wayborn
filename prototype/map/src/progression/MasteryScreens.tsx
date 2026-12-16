// Mastery paths and Compass Trials (M01 to M08, T01 to T06). Days, ownership and the pin are the server's.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { goalIcon } from "../economy/goalIcons";
import { useRecording } from "../WalkSession";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { ENTRANCE_ICONS, FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, Capsule, Icon, ProgressTrack, color, confirmAction, haptics, radius } from "../ui";
import { comparison, crestRows, entranceLead, ladder, nextStep, objective, pathProgress, todayLabel, type Objective } from "./model";
import { Actions, Group, ItemStage, RewardRow, SectionHead } from "./parts";
import { ProgressUnavailable } from "./states";
import { PATHS, PATH_NAMES, PATH_RULES, SIGNATURES, TRIAL_DISTANCE, type Path } from "./rules";
import type { ProgressionView } from "./types";

const TRIAL = "trial:triple_compass";
const SIGNATURE_ICONS = () => PATHS.map((path) => itemIcon(SIGNATURES[path].item));
const stepIcon = (path: Path, kind: string) =>
  kind === "item" ? itemIcon(SIGNATURES[path].item)
    : kind === "palette" ? itemIcon(SIGNATURES[path].palette)
      : kind === "entrance" ? ENTRANCE_ICONS[path]
        : kind === "frame" ? FRAME_ART[path]
          : SYMBOL_ICONS[path];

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
        ? { title: "Replace pinned objective?", message: `${old.title} will be unpinned. Its progress stays.`, confirmLabel: "Replace pin", cancelLabel: "Keep current" }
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
      <Button label={pinned ? "Remove pin" : "Pin objective"} icon={pinned ? "unpin" : "pin"} loading={pin.busy} onPress={() => void pin.change(pinned ? null : id)} />
      {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
    </>
  );
}

/** Where a pinned objective opens. */
export const objectiveRoute = (item: Objective): `/goals/mastery/${Path}` | "/goals/trial" => (item.path ? `/goals/mastery/${item.path}` : "/goals/trial");
export const objectiveIcon = (item: Objective) => (item.path ? stepIcon(item.path, item.max === 20 ? "item" : item.max === 50 ? "palette" : "emblem") : SYMBOL_ICONS.triple_compass);

function PinnedCard({ view }: { view: ProgressionView }) {
  const router = useRouter();
  const economy = useEconomy();
  const item = view.pin ? objective(view.pin.objective, view) : null;
  if (!item) return null;
  const signature = item.path && item.max === 20 ? SIGNATURES[item.path] : null;
  const preview = signature ? { ...economy.look, [signature.slot.toLowerCase()]: signature.item } : economy.look;
  const left = item.max - item.value;
  return (
    <Pressable testID="pinned-objective" accessibilityRole="button" onPress={() => router.push(objectiveRoute(item))} style={styles.pinned}>
      <CharacterShowcase look={preview} backdrop={economy.backdrop} height={145} footX={-70} footInset={12} cell={5} fade={[30, 100]} still style={styles.fill} />
      <View style={styles.pinnedText}>
        <View style={styles.pinnedLabel}>
          <Icon name="pin" size={14} color={color.accent} />
          <AppText variant="captionStrong" tone="textAccent">Pinned · Private</AppText>
        </View>
        <AppText variant="windowHeading">{item.title}</AppText>
        <AppText variant="caption" tone="textSecondary">
          {item.done ? "Completed" : item.path ? `${left} more ${PATH_NAMES[item.path]} ${left === 1 ? "day" : "days"}` : item.detail}
        </AppText>
      </View>
    </Pressable>
  );
}

/** M01 and M05: the Mastery segment of Goals. */
export function MasterySection() {
  const router = useRouter();
  const economy = useEconomy();
  const recording = useRecording();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your mastery paths" />;
  const first = PATHS.every((path) => view.days[path] === 0);
  return (
    <>
      {recording ? (
        <AppText variant="caption" tone="textSecondary" testID="mastery-recording">
          Recording. Paths update after the server confirms your adventure.
        </AppText>
      ) : null}
      {first ? (
        <>
          <ItemStage images={SIGNATURE_ICONS()} backdrop={economy.backdrop} height={156} label="The three signature rewards" />
          <AppText variant="cardTitle">Start with any path</AppText>
          <AppText variant="body" tone="textSecondary">Earn up to one day per path each UTC day. There’s no streak to keep.</AppText>
        </>
      ) : (
        <PinnedCard view={view} />
      )}
      <SectionHead title="Mastery paths" action="How it works" onPress={() => router.push("/goals/mastery-how")} />
      {PATHS.map((path) => {
        const days = view.days[path];
        const next = nextStep(path, days);
        const left = next.days - days;
        return (
          <Pressable key={path} testID={`path-${path}`} accessibilityRole="button" onPress={() => router.push(`/goals/mastery/${path}`)} style={styles.path}>
            <Image source={SYMBOL_ICONS[path]} resizeMode="contain" style={styles.symbol} accessibilityIgnoresInvertColors />
            <View style={styles.grow}>
              <View style={styles.line}>
                <AppText variant="cardTitle" style={styles.grow}>{PATH_NAMES[path]}</AppText>
                <AppText variant="link" tone="textAccent">{`${days} ${days === 1 ? "day" : "days"}`}</AppText>
              </View>
              <AppText variant="caption" tone="textSecondary">
                {first ? PATH_RULES[path].short : `${left} ${left === 1 ? "day" : "days"} to ${next.name}`}
              </AppText>
              <ProgressTrack value={days} max={next.days} label={`${PATH_NAMES[path]}, ${days} of ${next.days} days`} />
            </View>
            <Icon name="chevronRight" size={18} color={color.textSecondary} />
          </Pressable>
        );
      })}
      <AppText variant="caption" tone="textSecondary">Each path counts once per UTC day. No streaks.</AppText>
    </>
  );
}

/** T01: the Trials segment of Goals. */
export function TrialsSection() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="Compass Trials" />;
  const earned = view.honors.includes(TRIAL);
  return (
    <>
      <SectionHead title="Compass Trials" />
      <ItemStage images={[SYMBOL_ICONS.triple_compass]} backdrop={economy.backdrop} height={196} label="Triple compass crest" />
      <AppText variant="sheetTitle" tone="textAccent">Triple compass</AppText>
      <AppText variant="body" tone="textSecondary">Go the distance, explore and close a loop in one adventure to earn the crest.</AppText>
      <Group>
        <RewardRow testID="open-trial" image={SYMBOL_ICONS.triple_compass} title="View requirements"
          detail={earned ? "Crest earned" : "One crest · No time limit"} onPress={() => router.push("/goals/trial")} />
        {comparison(view) ? (
          <RewardRow divided testID="open-trial-result" image={goalIcon("boot")} title="Today’s result"
            detail={comparison(view)!.title} onPress={() => router.push("/goals/trial-result")} />
        ) : null}
      </Group>
    </>
  );
}

/** M02 to M04. */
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
  const left = next.days - days;
  const preview = { ...economy.look, [signature.slot.toLowerCase()]: signature.item };
  const rules = PATH_RULES[path];
  const today = view ? pathProgress(path, view.today) : null;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/goals"));

  return (
    <PushedScreen title={PATH_NAMES[path]} testID="path-screen" onBack={back}>
      {!view || !today ? (
        <ProgressUnavailable what="this path" />
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Play the preview motion" onPress={() => setReplay((n) => n + 1)}>
            <CharacterShowcase look={preview} backdrop={economy.backdrop} height={202} footInset={30} cell={6}
              entrance={entranceLead(preview, view.appearance, signature.item)} replay={replay}>
              <Capsule tone="accent" label="Preview" style={styles.chip} />
            </CharacterShowcase>
          </Pressable>
          <View style={styles.line}>
            <AppText variant="totalReward" tone="textAccent" style={styles.grow}>{`${days} ${days === 1 ? "day" : "days"}`}</AppText>
            <AppText variant="link" tone="textAccent">{`${left} ${left === 1 ? "day" : "days"} left`}</AppText>
          </View>
          <ProgressTrack value={days} max={next.days} label={`${days} of ${next.days} days`} />
          <SectionHead title={next.name} action="All rewards" onPress={() => router.push(`/goals/rewards/${path}`)} />
          <View style={styles.panel} testID="path-today">
            <View style={styles.line}>
              <AppText variant="cardTitle" style={styles.grow}>Today</AppText>
              <AppText variant="link">{path === "loopkeeper" ? `${today.value} of 1 loop` : todayLabel(path, view.today)}</AppText>
            </View>
            <AppText variant="body" tone="textSecondary">
              {path === "loopkeeper"
                ? "Close a valid loop. Already held or protected ground counts, even when no places change hands."
                : path === "pathfinder"
                  ? "Reach 20 places. A new place counts one; five revisits on the same date count one."
                  : "Cover 3 km of walking effort. Running counts 0.75 per metre and cycling 0.30."}
            </AppText>
            {path === "wayfarer" || path === "pathfinder" ? (
              <ProgressTrack value={today.value} max={today.target} tone="green" label={`Today, ${rules.today}`} />
            ) : null}
            <AppText variant="caption" tone="textSuccess">{today.done ? "Done for today" : "One day per UTC finish date"}</AppText>
          </View>
          {path === "loopkeeper" && view.unknownLoops ? (
            <AppText variant="caption" tone="textTertiary">Some older adventures have no loop record, so their dates can’t count here.</AppText>
          ) : null}
          <AppText variant="link" tone="textSecondary" align="center">Confirmed adventures only. Keep every day.</AppText>
          <PinButton id={`${path}:${next.days}`} />
        </>
      )}
    </PushedScreen>
  );
}

/** M06, D02, D03: every step of one path. */
export function PathRewardsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { path: raw } = useLocalSearchParams<{ path: string }>();
  const path = PATHS.find((item) => item === raw) ?? "loopkeeper";
  const view = economy.progression;
  const days = view?.days[path] ?? 0;
  const signature = SIGNATURES[path];
  const open = (kind: string) =>
    kind === "item" || kind === "palette" || kind === "entrance"
      ? () => router.push(`/profile/signature/${signature.item}`)
      : undefined;
  return (
    <PushedScreen title="Path rewards" testID="path-rewards-screen" onBack={() => router.back()}>
      {!view ? (
        <ProgressUnavailable what="these rewards" />
      ) : (
        <>
          <View style={styles.line}>
            <Image source={SYMBOL_ICONS[path]} resizeMode="contain" style={styles.symbol} accessibilityIgnoresInvertColors />
            <View>
              <AppText variant="windowHeading" tone="textAccent">{PATH_NAMES[path]}</AppText>
              <AppText variant="caption" tone="textSecondary">{`${days} qualifying ${days === 1 ? "day" : "days"}`}</AppText>
            </View>
          </View>
          {ladder(path, days).map((row) => (
            <RewardRow
              key={row.days}
              testID={`step-${row.days}`}
              image={stepIcon(path, row.kind)}
              title={row.days === 1 ? "Emblem" : row.kind === "frame" ? row.name.replace(`${PATH_NAMES[path]} frame`, "Profile frame") : row.name}
              detail={`${row.days} ${row.days === 1 ? "day" : "days"}`}
              highlight={row.state === "next"}
              trailing={row.state === "earned" ? { text: "Owned", tone: "textSuccess" } : row.state === "next" ? { text: "Next", tone: "textAccent" } : { text: "Locked", tone: "textSecondary" }}
              onPress={open(row.kind)}
            />
          ))}
          <AppText variant="caption" tone="textSecondary">Another frame every 365 days. All styles stay.</AppText>
        </>
      )}
    </PushedScreen>
  );
}

/** M07. */
export function HowMasteryScreen() {
  const router = useRouter();
  const economy = useEconomy();
  /** Midnight UTC of the server's day, on this device's clock. */
  const midnight = new Date((economy.progression?.today.day ?? 0) * 86_400_000).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const sections = [
    ["One date, three paths", "Progress on all three at once. Each counts once per day, even across several trips."],
    ["Finish time sets the date", `Days start at midnight UTC, ${midnight} here today. Your days never need to be in a row.`],
    ["Late syncs count", "Confirmed adventures still add past days. Expired goals stay closed."],
    ["Keep what you earn", "Earn gear after 20 days. Later rewards add styles without replacing earlier ones."],
  ];
  return (
    <PushedScreen title="How mastery works" testID="mastery-how-screen" onBack={() => router.back()}>
      <ItemStage images={PATHS.map((path) => SYMBOL_ICONS[path])} backdrop={economy.backdrop} height={156} label="The three path emblems" />
      {sections.map(([title, body]) => (
        <View key={title} style={styles.how}>
          <AppText variant="cardTitle" tone="textAccent" accessibilityRole="header">{title}</AppText>
          <AppText variant="body" tone="textSecondary">{body}</AppText>
        </View>
      ))}
    </PushedScreen>
  );
}

/** T02 and T03. Once earned, the rows show what that one confirmed adventure actually did. */
export function TrialScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const pin = usePin();
  const view = economy.progression;
  const earned = !!view?.honors.includes(TRIAL);
  const met = earned && view?.crest ? crestRows(view.crest) : null;
  const requirements = [
    { icon: goalIcon("boot"), title: "Distance", detail: met?.distance ?? `Walk ${TRIAL_DISTANCE.walk / 1000} km, run ${TRIAL_DISTANCE.run / 1000} km or cycle ${TRIAL_DISTANCE.cycle / 1000} km` },
    { icon: goalIcon("compass"), title: met?.places ?? "20 places", detail: met?.placesDetail ?? "1 new place or 5 revisits per credit" },
    { icon: goalIcon("loop"), title: "One valid loop", detail: met?.loop ?? "Ground you already hold counts" },
  ];
  return (
    <PushedScreen title="Triple compass" testID="trial-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/goals"))}>
      {!view ? (
        <ProgressUnavailable what="this trial" />
      ) : (
        <>
          <View>
            <ItemStage images={[SYMBOL_ICONS.triple_compass]} backdrop={economy.backdrop} height={170} label="Triple compass crest" />
            <Capsule tone={earned ? "success" : "accent"} label={earned ? "Earned" : "Crest"} testID={earned ? "trial-earned" : "trial-crest"} style={styles.chip} />
          </View>
          <AppText variant="cardTitle">One confirmed adventure</AppText>
          <Group testID="trial-requirements">
            {requirements.map((item, i) => <RewardRow key={item.title} divided={i > 0} image={item.icon} title={item.title} detail={item.detail} />)}
          </Group>
          {earned ? (
            <>
              <AppText variant="body" tone="textSecondary">The crest is yours to keep. Repeating the trial won’t award another one.</AppText>
              <Actions>
                <Button label="View collection" icon="owned" onPress={() => router.push("/profile/collection")} />
                {pin.current === TRIAL ? <Button variant="secondary" label="Remove pin" icon="unpin" loading={pin.busy} onPress={() => void pin.change(null)} /> : null}
                {pin.error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{pin.error}</AppText> : null}
              </Actions>
            </>
          ) : (
            <>
              <AppText variant="body" tone="textSecondary">All three must come from the same adventure. Pinning is optional and private.</AppText>
              <Actions>
                {comparison(view) ? <Button variant="secondary" label="Today’s result" icon="compass" onPress={() => router.push("/goals/trial-result")} /> : null}
                <PinButton id={TRIAL} />
              </Actions>
            </>
          )}
        </>
      )}
    </PushedScreen>
  );
}

/** T04: today's adventures side by side, when together they moved paths but none met the trial alone. */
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
          <ItemStage images={view.today.paths.map((path) => SYMBOL_ICONS[path])} backdrop={economy.backdrop} height={170} label="The paths advanced today" />
          <AppText variant="sheetTitle" tone="textAccent" accessibilityRole="header">{result.title}</AppText>
          <AppText variant="body" tone="textSecondary">{result.body}</AppText>
          <SectionHead title={result.heading} />
          <Group testID="trial-walks">
            {result.rows.map((row, i) => (
              <RewardRow key={row.key} divided={i > 0} image={goalIcon("boot")} title={row.title} detail={row.detail} />
            ))}
          </Group>
          <Actions>
            <Button label="View mastery" icon="compass" onPress={() => router.push({ pathname: "/goals", params: { section: "mastery" } })} />
          </Actions>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, gap: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 14 },
  fill: { position: "absolute", left: 0, right: 0, top: 0, borderWidth: 0 },
  pinnedLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  pinned: { height: 145, borderRadius: radius.panel, overflow: "hidden" },
  pinnedText: { position: "absolute", left: 18, top: 0, bottom: 0, width: 190, justifyContent: "center", gap: 6 },
  path: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  symbol: { width: 44, height: 44 },
  chip: { position: "absolute", left: 12, top: 12 },
  panel: { padding: 16, gap: 10, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  how: { gap: 6, marginTop: 8 },
});
