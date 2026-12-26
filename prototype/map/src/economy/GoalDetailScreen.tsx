// One goal, its note filling the screen (design/places goals 12, 13, 14, 17): the target, its reward and both cutoffs.
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { PaperTrack, pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen } from "../places/PlaceScreen";
import { PaperFact, PaperFigures, PaperLine, PaperRule, Sheet, onWood, woodArt } from "../places/wood";
import { AppText, Button, Icon, Appear, Tap, Turn, color, haptics, places, type ColorRole, type IconName } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { goalIcon } from "./goalIcons";
import { countLabel, facts } from "./goalText";
import { OUTING_M, anyWay, countsPlaces, findGoal, goalHeading, goalKey, goalPaper, grouped, type CollectProblem, type GoalCard } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { usePendingPlaces, useServerNow } from "./serverTime";
import { useCollect } from "./useCollect";

export function GoalDetailScreen() {
  const router = useRouter();
  const { id, window } = useLocalSearchParams<{ id: string; window: string }>();
  const economy = useEconomy();
  const card = findGoal(economy.goals, id, Number(window));
  const now = useServerNow(economy.goals?.serverNow ?? 0, economy.goalsAt);
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/goals"));
  const state = card ? goalState(card, now) : null;
  const title = !card ? "Goal"
    : state === "ended" ? "Expired goal"
      : state === "complete" ? "Goal complete"
        : card.window.cadence === "daily" ? "Daily goal" : "Weekly goal";
  return (
    <PlaceScreen testID="goal-screen" headerPlace="boardHeader" ground={places.wood} art={woodArt} header={<PlaceNavHeader title={title} onBack={back} />}>
      {({ inset, banner }) => (
        <View style={[styles.body, { paddingBottom: inset + banner + 22 }]}>
          {card ? <Detail {...card} now={now} /> : <OfflineNotice what="this goal" />}
        </View>
      )}
    </PlaceScreen>
  );
}

function criteria({
  goal,
  window,
}: GoalCard): { icon: IconName; text: string }[] {
  const what: Record<GoalCard["goal"]["metric"], string> = {
    new_cells: "Places you discover for the first time",
    effort_places: "Each new place counts once. Five revisits count as one.",
    distance_m: "Distance of your adventures",
    effort_distance: `${anyWay(goal.target)}. You can mix activities.`,
    longest_effort: `${anyWay(goal.target)}, in one adventure. Pausing is fine.`,
    outings: `${anyWay(OUTING_M)}, in each of ${grouped(goal.target)} adventures.`,
    places_passed: "Every place you pass, new or old. Each counts once in every adventure.",
    best_places: "Your best adventure. Each new place counts once. Five revisits count as one.",
    loops: "Every closed loop that captures an area. One adventure can have more than one.",
    looped_places: "Places inside your closed loops, also ones you already own",
    captures: "Adventures that capture an area with a closed loop",
    active_days: "Days with a confirmed adventure",
  };
  return [
    { icon: "sparkles", text: what[goal.metric] },
    {
      icon: "walk",
      text: goal.modes
        ? `Activity · ${goal.modes.join(" and ")}`
        : "Walk, run or cycle",
    },
    ...(goal.metric === "effort_distance" || goal.metric === "effort_places"
      ? [
          {
            icon: "shieldCheck" as IconName,
            text: `One reward a ${window.cadence === "daily" ? "day" : "week"}, however you reach it`,
          },
        ]
      : []),
    { icon: "shieldCheck", text: "Confirmed adventures only" },
    {
      icon: "clock",
      text:
        window.cadence === "daily"
          ? "Today’s window, in your timezone"
          : "This week’s window, in your timezone",
    },
  ];
}

const cutoff = (time: number) =>
  new Date(time).toLocaleString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Which frame a goal follows: 12 and 13 (running), 14 (complete, ready to collect) or 17 (its time passed). A collected goal keeps its running layout. */
type GoalState = "running" | "complete" | "ended";
const goalState = ({ goal, window }: GoalCard, now: number): GoalState =>
  goal.status !== "claimed" && now >= window.claimUntil ? "ended" : goal.status === "complete" ? "complete" : "running";

/** "All 20 credits confirmed." under a complete goal (design/journeys G02). */
function confirmedLine(goal: GoalCard["goal"]): string {
  const n = grouped(goal.target);
  switch (goal.metric) {
    case "new_cells":
    case "effort_places":
    case "best_places":
      return `All ${n} credits confirmed.`;
    case "active_days":
      return `All ${n} days confirmed.`;
    case "places_passed":
    case "looped_places":
      return `All ${n} places confirmed.`;
    case "outings":
      return goal.target === 2 ? "Both adventures confirmed." : `All ${n} adventures confirmed.`;
    case "captures":
    case "loops":
      return goal.target === 1 ? "Your loop is confirmed." : `All ${n} loops confirmed.`;
    default:
      return "Your distance is confirmed.";
  }
}

/** The ink of a goal's own figure on its paper. */
const VALUE_TONE: Record<ReturnType<typeof goalPaper>, ColorRole> = {
  distance: "textInkDistance", places: "textInkPlaces", loop: "textInkDone", days: "textInkDays",
};
const PROBLEM: Record<CollectProblem, string> = {
  unreachable: "Couldn’t reach Wayborn. Try again. A reward is never paid twice.",
  closed: "The time to collect this reward has passed.",
  unconfirmed: "Wayborn hasn’t confirmed enough progress for this goal yet.",
};

function Detail({ goal, window, now }: GoalCard & { now: number }) {
  const openTab = useOpenTab();
  const card = { goal, window };
  const { current, problems, collect, finish } = useCollect();
  // Here the note stays up: the result opens as soon as the server has paid.
  const paid = current?.stage === "paid";
  useEffect(() => {
    if (paid) finish();
  }, [paid, finish]);
  const syncing = usePendingPlaces(window);
  const done = Math.min(goal.progress, goal.target);
  const pending = countsPlaces(goal) && goal.status === "in_progress" ? Math.min(syncing, goal.target - done) : 0;
  const heading = goalHeading(goal, true);
  const state = goalState(card, now);
  const kind = goalPaper(goal);
  const weekly = window.cadence === "weekly";
  const art = (size: number) => (
    <Image source={goalIcon(goal.icon)} style={[styles.art, { width: size, height: size }, state === "ended" && styles.endedArt, pixelated]} accessibilityIgnoresInvertColors />
  );
  const track = (colour: string) => <PaperTrack value={done} max={goal.target} pending={pending} height={10} colour={colour} label={countLabel(goal)} />;
  const figures = <PaperFigures items={[{ value: `+${grouped(goal.xp)}`, label: "XP" }, { value: `+${grouped(goal.coins)}`, label: "Coins" }]} />;

  if (state === "ended")
    return (
      <Sheet kind="closed" contentStyle={styles.ended}>
        {art(72)}
        <AppText variant="sheetGoal" tone="textInk" align="center" accessibilityRole="header" style={styles.endedTitle}>This goal has ended</AppText>
        <AppText variant="stripReward" tone="textInkClosed" align="center" style={styles.endedMeta} testID="goal-progress">{facts(heading.title, `${countLabel(goal)} confirmed`)}</AppText>
        <View style={styles.endedTrack}>{track(places.bar.closed)}</View>
        <PaperRule style={styles.endedRule} />
        <View style={styles.endedNote}>
          <Icon name="time" size={20} color={places.ink} />
          <AppText variant="sheetRow" tone="textInkClosed" style={styles.grow}>Late syncs can still count toward mastery.</AppText>
        </View>
      </Sheet>
    );

  if (state === "complete") {
    const problem = problems[goalKey(card)];
    return (
      <>
        <Sheet kind="ready" pinned={false} style={styles.sheet} contentStyle={styles.complete}>
          {art(108)}
          <AppText variant="sheetGoal" tone="textInk" align="center" accessibilityRole="header" style={styles.completeTitle}>{heading.title}</AppText>
          <AppText variant="sheetValue" tone="textInkDone" align="center" style={styles.value} testID="goal-progress">{countLabel(goal)}</AppText>
          <View style={styles.completeTrack}>{track(color.textInkDone)}</View>
          <AppText variant="sheetRow" tone="textInkSoft" align="center" style={styles.completeLine}>{confirmedLine(goal)}</AppText>
          <View style={styles.completeFigures}>{figures}</View>
          <PaperRule style={styles.completeRule} />
          <PaperFact label="Collect by" value={cutoff(window.claimUntil)} height={59} />
          <PaperRule />
        </Sheet>
        {problem ? <AppText variant="stripReward" tone="textOnWood" align="center" accessibilityRole="alert" style={styles.problem}>{PROBLEM[problem]}</AppText> : null}
        {problem === "closed" ? null : (
          <Button testID="collect-reward" label={problem ? "Try again" : "Collect"} accessibilityLabel={problem ? "Try again to collect" : "Collect"} icon={problem ? "retry" : "gift"}
            loading={!!current} onPress={() => void collect(card)} style={[styles.action, onWood]} />
        )}
      </>
    );
  }

  const conversion = goal.metric === "effort_places" || goal.metric === "best_places" ? "One new place or five revisits earn one credit."
    : goal.metric === "places_passed" || goal.metric === "looped_places" ? goal.subtitle : (heading.detail ?? goal.subtitle);
  // A week of days needs no conversion; a week of distance or places does.
  const converts = !weekly || goal.metric === "effort_distance" || goal.metric === "effort_places";
  const factHeight = weekly ? 45 : 54;
  return (
    <>
      <Sheet kind={kind} style={styles.sheet} contentStyle={weekly ? styles.weekly : styles.daily}>
        {art(weekly ? 60 : 72)}
        <AppText variant="sheetGoal" tone="textInk" align="center" accessibilityRole="header" style={weekly ? styles.weeklyTitle : styles.title}>{heading.title}</AppText>
        <AppText variant="sheetValue" tone={VALUE_TONE[kind]} align="center" style={weekly ? undefined : styles.value} testID="goal-progress">{countLabel(goal)}</AppText>
        <View style={weekly ? styles.weeklyTrack : styles.track}>{track(places.bar[kind])}</View>
        {pending > 0 ? (
          <AppText variant="noteLine" tone="textInkSoft" align="center" style={styles.pending}>{`${done} confirmed · ${pending} syncing, not counted yet`}</AppText>
        ) : null}
        {converts ? <AppText variant="noteLine" tone="textInkSoft" align="center" style={weekly ? styles.pending : styles.conversion}>{conversion}</AppText> : null}
        <View style={weekly ? styles.weeklyFigures : styles.figures}>{figures}</View>
        <PaperRule style={weekly ? styles.weeklyRule : styles.rule} />
        <PaperFact label="Finish by" value={cutoff(window.end)} height={factHeight} />
        <PaperRule />
        <PaperFact label="Sync and collect by" value={cutoff(window.claimUntil)} height={factHeight} />
        <PaperRule />
        {now >= window.end && goal.status === "in_progress" ? <AppText variant="sheetRow" tone="textInkSoft" style={styles.over}>Goal ended</AppText> : null}
        <WhatCounts card={card} tint={places.bar[kind]} />
      </Sheet>
      {goal.status === "claimed" ? (
        <View style={[styles.action, styles.collected]}>
          <Icon name="confirmed" size={22} color={color.success} />
          <AppText variant="primaryButton" tone="textSuccess">Reward collected</AppText>
        </View>
      ) : (
        <Button label="Go to Map" icon="map" onPress={() => openTab("/")} style={[styles.action, onWood]} />
      )}
    </>
  );
}

function WhatCounts({ card, tint }: { card: GoalCard; tint: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <Tap accessibilityRole="button" accessibilityLabel="What counts?" accessibilityState={{ expanded }} aria-expanded={expanded} style={styles.counts}
        onPress={() => {
          haptics.selection();
          setExpanded(!expanded);
        }}>
        <Icon name="help" size={20} color={places.ink} />
        <AppText variant="sheetRowStrong" tone="textInk" style={styles.grow}>What counts?</AppText>
        <Turn on={expanded} degrees={180}><Icon name="chevronDown" size={20} color={places.ink} /></Turn>
      </Tap>
      {expanded ? (
        <Appear rise={-6} style={styles.rules} testID="goal-rules">
          {criteria(card).map((row) => <PaperLine key={row.text} {...row} tint={tint} />)}
        </Appear>
      ) : null}
    </>
  );
}

// Papers start 113 down the frame, 13 under the header. Distances inside are the frames' own.
const styles = StyleSheet.create({
  body: { flexGrow: 1, paddingTop: 13, paddingHorizontal: 24 },
  sheet: { flexGrow: 1, minHeight: 480 },
  grow: { flex: 1 },
  art: { alignSelf: "center" },
  daily: { paddingTop: 21, paddingBottom: 24 },
  weekly: { paddingTop: 15, paddingBottom: 24 },
  title: { marginTop: 12 },
  weeklyTitle: { marginTop: 8 },
  weeklyTrack: { marginTop: 7 },
  value: { marginTop: 3 },
  track: { marginTop: 13 },
  pending: { marginTop: 8 },
  conversion: { marginTop: 12 },
  figures: { marginTop: 21 },
  weeklyFigures: { marginTop: 14 },
  rule: { marginTop: 23 },
  weeklyRule: { marginTop: 14 },
  over: { marginTop: 8 },
  counts: { flexDirection: "row", alignItems: "center", gap: 11, minHeight: 48, marginTop: 8 },
  rules: { gap: 6, paddingTop: 2 },
  action: { marginTop: 28 },
  collected: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 54 },
  complete: { paddingTop: 29, paddingBottom: 36 },
  completeTitle: { marginTop: 24 },
  completeTrack: { marginTop: 20 },
  completeLine: { marginTop: 16 },
  completeFigures: { marginTop: 32 },
  completeRule: { marginTop: 31 },
  problem: { marginTop: 18 },
  ended: { paddingTop: 23, minHeight: 360, paddingBottom: 40 },
  endedArt: { opacity: 0.45 },
  endedTitle: { marginTop: 15 },
  endedMeta: { marginTop: 11 },
  endedTrack: { marginTop: 18 },
  endedRule: { marginTop: 30 },
  endedNote: { flexDirection: "row", gap: 12, marginTop: 20 },
});
