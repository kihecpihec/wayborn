// GOL-01 Goals overview. Windows, progress and claim state are the server's; the countdown runs on the
// server's clock. Places waiting to sync are drawn dashed and never counted.
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { TabScreen } from "../navigation/TabScreen";
import { useProfileModel } from "../profile/ProfileScreen";
import { useWalkSession } from "../WalkSession";
import { AppText, Button, Capsule, Coin, CoinBalance, GlassRoundButton, Icon, ProgressTrack, Segmented, XpBar, color, haptics, radius, layout } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { MasterySection, TrialsSection, objectiveIcon, objectiveRoute } from "../progression/MasteryScreens";
import { objective } from "../progression/model";
import { Group, RewardRow, SectionHead } from "../progression/parts";
import { goalIcon } from "./goalIcons";
import { countsPlaces, goalSections, progressLabel, timeLeft, type GoalCard } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { GoalWindow } from "./types";

/** The server's clock, ticking: its time at the last answer plus the time since. */
export function useServerNow(serverNow: number, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return serverNow + Math.max(0, now - receivedAt);
}

/** New places of adventures waiting to sync, when every one of them finished inside this window. */
export function usePendingPlaces(window: GoalWindow): number {
  const { walks } = useWalkSession();
  const waiting = walks.entries.filter((e) => ["pending", "uploading", "held"].includes(e.state.state));
  if (!waiting.length || walks.discoveryIncomplete) return 0;
  if (!waiting.every((e) => e.finishedAt >= window.start && e.finishedAt < window.end)) return 0;
  return [...walks.waitingCells].filter((cell) => !walks.confirmed.has(cell)).length;
}

export function GoalsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const profile = useProfileModel();
  const view = economy.goals;
  const now = useServerNow(view?.serverNow ?? 0, economy.goalsAt);
  const sections = view ? goalSections(view) : null;
  const end = (cards: GoalCard[]) => cards[0]?.window.end;
  const progression = economy.progression;
  const [segment, setSegment] = useState<"goals" | "mastery" | "trials">("goals");
  // Another screen can ask for a segment once ("View mastery"); the request is cleared when honoured.
  const { section } = useLocalSearchParams<{ section?: string }>();
  if (section === "mastery" && segment !== "mastery") setSegment("mastery");
  useEffect(() => {
    if (section) router.setParams({ section: undefined });
  }, [section, router]);
  const pinned = progression?.pin ? objective(progression.pin.objective, progression) : null;

  // A window that rolled over while the screen was open: ask the server for the new one.
  const refresh = economy.refresh;
  const passed = !!sections && [end(sections.daily), end(sections.weekly)].some((e) => e !== undefined && now >= e);
  useEffect(() => {
    if (!passed) return;
    const timer = setTimeout(() => void refresh(), 1000);
    return () => clearTimeout(timer);
  }, [passed, refresh]);

  const header = (
    <View style={styles.header}>
      <AppText variant="goalsTitle" accessibilityRole="header" style={styles.grow}>
        Goals
      </AppText>
      <GlassRoundButton
        icon="history"
        accessibilityLabel="Completed goals"
        testID="goal-history"
        onPress={() => {
          haptics.selection();
          router.push("/goals/history");
        }}
      />
    </View>
  );

  return (
    <TabScreen title="Goals" header={header}>
      {progression ? (
        <Segmented label="Goals sections" value={segment} onChange={setSegment}
          options={[{ value: "goals", label: "Goals" }, { value: "mastery", label: "Mastery" }, { value: "trials", label: "Trials" }]} />
      ) : null}
      {progression && segment === "mastery" ? <MasterySection /> : progression && segment === "trials" ? <TrialsSection /> : (
        <>
      <View style={styles.hero} testID="goals-hero">
        {/* GOL-01: the saved scene behind the whole card, the character on the left, text over the faded right. */}
        <CharacterShowcase look={economy.look} backdrop={economy.backdrop} height={118} footX={52} footInset={14} fade={[24, 70]} cell={4} style={styles.scene} />
        {/* Behind the body, not around it: the coin balance is its own button. */}
        {progression ? (
          <Pressable testID="goals-hero-open" style={StyleSheet.absoluteFill} accessibilityRole="button"
            accessibilityLabel="Your level rewards" onPress={() => router.push("/profile/level")} />
        ) : null}
        <View style={styles.character} pointerEvents="none" />
        <View style={styles.heroBody} pointerEvents="box-none">
          <View style={styles.heroTop} pointerEvents="box-none">
            <AppText variant="goalLevel" tone="textAccent" style={styles.grow}>
              {profile.kind === "ready" ? `Level ${profile.level}` : "Level –"}
            </AppText>
            <CoinBalance size="small" balance={economy.balance} onPress={() => router.push("/profile/wallet")} />
          </View>
          {profile.kind === "ready" ? (
            <>
              <XpBar
                levelStartXp={profile.levelStartXp}
                levelEndXp={profile.levelEndXp}
                confirmedXp={profile.confirmedXp}
                accessibilityLabel={profile.accessibilityLabel}
              />
              <AppText variant="captionStrong" tone="textSecondary">{`${profile.xpLabel} confirmed`}</AppText>
            </>
          ) : null}
          <AppText variant="caption" tone="textTertiary">
            Goal rewards add to your level and coins
          </AppText>
        </View>
      </View>
      {pinned ? (
        <>
          <SectionHead title="Pinned for you" action="Edit" onPress={() => router.push(objectiveRoute(pinned))} />
          <Group>
            <RewardRow testID="goals-pinned" image={objectiveIcon(pinned)} title={pinned.title} detail={pinned.done ? "Completed" : pinned.detail}
              onPress={() => router.push(objectiveRoute(pinned))} />
          </Group>
        </>
      ) : null}
      {!view || !sections ? (
        <OfflineNotice what="your goals" />
      ) : (
        <>
          <Section title="Daily" chip={end(sections.daily) ? `Resets in ${timeLeft(end(sections.daily)!, now)}` : null} cards={sections.daily} />
          <Section title="Weekly" chip={end(sections.weekly) ? `${timeLeft(end(sections.weekly)!, now)} left` : null} cards={sections.weekly} />
          {sections.earlier.length ? <Section title="Ready to claim" chip={null} cards={sections.earlier} /> : null}
          {economy.status === "offline" ? (
            <>
              <AppText variant="caption" tone="textSecondary">
                Offline. This is the last progress received.
              </AppText>
              <Button variant="secondary" label="Try again" icon="retry" onPress={() => void economy.refresh()} />
            </>
          ) : null}
        </>
      )}
        </>
      )}
    </TabScreen>
  );
}

function Section({ title, chip, cards }: { title: string; chip: string | null; cards: GoalCard[] }) {
  return (
    <>
      <View style={styles.sectionHead}>
        <AppText variant="windowHeading" accessibilityRole="header" style={styles.grow}>
          {title}
        </AppText>
        {chip ? <Capsule label={chip} icon="timer" testID={`window-${title.toLowerCase()}`} /> : null}
      </View>
      {cards.map((card) => (
        <GoalCardView key={`${card.goal.id}:${card.window.start}`} {...card} />
      ))}
    </>
  );
}

export function GoalCardView({ goal, window }: GoalCard) {
  const router = useRouter();
  const places = usePendingPlaces(window);
  const pending = countsPlaces(goal) && goal.status === "in_progress" ? places : 0;
  const complete = goal.status === "complete";
  const claimed = goal.status === "claimed";
  const label = `${progressLabel(goal)}${complete ? " · complete" : claimed ? " · collected" : ""}${
    pending ? ` · +${pending} waiting to sync` : ""
  }`;
  return (
    <View style={[styles.card, complete && styles.cardComplete]} testID={`goal-${goal.id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${goal.title}, ${goal.subtitle}, ${label}, reward ${goal.xp} XP and ${goal.coins} coins`}
        onPress={() => {
          haptics.selection();
          router.push(`/goals/${goal.id}?window=${window.start}`);
        }}
        style={styles.cardPress}
      >
        <View style={[styles.tile, complete && styles.tileComplete]}>
          <Image source={goalIcon(goal.icon)} style={styles.icon} />
        </View>
        <View style={styles.grow}>
          <AppText variant="sectionHeader">{goal.title}</AppText>
          <AppText variant="caption" tone="textSecondary" style={styles.subtitle}>
            {goal.subtitle}
          </AppText>
          <ProgressTrack
            value={goal.progress}
            max={goal.target}
            pending={pending}
            tone={complete || claimed ? "green" : "gold"}
            label={`${goal.title}: ${label}`}
          />
          <AppText variant="captionStrong" tone="textSecondary">
            {label}
          </AppText>
        </View>
        {complete ? null : claimed ? (
          <Icon name="confirmed" size={24} color={color.success} />
        ) : (
          <View style={styles.rewards}>
            <View style={styles.reward}>
              <Icon name="star" size={14} color={color.accent} />
              <AppText variant="coinSmall" tone="textAccent" chrome>{`+${goal.xp}`}</AppText>
            </View>
            <View style={styles.reward}>
              <Coin size={14} />
              <AppText variant="coinSmall" tone="textAccent" chrome>{`+${goal.coins}`}</AppText>
            </View>
          </View>
        )}
      </Pressable>
      {complete ? (
        <Button
          testID={`claim-${goal.id}`}
          label="Claim"
          accessibilityLabel={`Claim ${goal.title}`}
          onPress={() => router.push(`/claim?goal=${goal.id}&window=${window.start}`)}
          style={styles.claim}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: layout.screenMargin },
  grow: { flex: 1, gap: 2 },
  hero: {
    minHeight: 118,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: color.backgroundDeep,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    padding: 14,
  },
  scene: { position: "absolute", left: 0, right: 0, top: 0, borderWidth: 0 },
  character: { width: 72, height: 80 },
  heroBody: { flex: 1, gap: 6 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionHead: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: color.strokeCard,
    backgroundColor: color.surfaceRaised,
    paddingRight: 14,
  },
  cardComplete: { borderColor: color.accent, backgroundColor: "#ffcc4314" },
  cardPress: { flex: 1, flexDirection: "row", gap: 14, padding: 14, paddingRight: 0, alignItems: "flex-start" },
  tile: { width: 56, height: 56, borderRadius: 18, backgroundColor: "#24406a", alignItems: "center", justifyContent: "center" },
  tileComplete: { backgroundColor: color.accentTint },
  icon: { width: 44, height: 44 },
  subtitle: { marginBottom: 6 },
  rewards: { gap: 6, alignItems: "flex-end" },
  reward: { flexDirection: "row", alignItems: "center", gap: 4 },
  claim: { alignSelf: "center", minWidth: 92, minHeight: 44, marginLeft: 10 },
});
