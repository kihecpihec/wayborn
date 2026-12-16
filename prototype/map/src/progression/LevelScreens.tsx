// Level progress and the reward roadmap (L01, L03, L04, L06), and past rewards (R05, R06).
import { useState, type ComponentProps } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, Capsule, ProgressTrack, Segmented, color, radius } from "../ui";
import { countLabel, honorName, levelProgress, nextLevelReward, numberRanges } from "./model";
import { Actions, Group, RewardRow, SectionHead } from "./parts";
import { LEVEL_ITEMS, PATHS, PATH_NAMES, levelCoins, levelXp, signaturePath } from "./rules";
import { ProgressState, ProgressUnavailable } from "./states";
import type { Grant } from "./types";

const COIN = require("../../assets/ui/coin.png");
/** From this text size the level screen stacks its content (S06). */
const LARGE_TYPE = 1.3;

export function LevelProgressScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const { fontScale } = useWindowDimensions();
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view) {
    return (
      <PushedScreen title="Level progress" testID="level-screen" onBack={back}>
        <ProgressUnavailable what="your levels" />
      </PushedScreen>
    );
  }
  const { start, end, remaining, next } = levelProgress(view.xp, view.level);
  const coming = LEVEL_ITEMS.filter((item) => item.level > view.level).slice(0, 2);
  const patch = nextLevelReward(view.level);
  if (fontScale >= LARGE_TYPE) {
    const upcoming = coming[0];
    return (
      <PushedScreen title="Level progress" testID="level-screen" onBack={back}>
        <View style={styles.stacked} testID="level-large">
          <AppText variant="goalsTitle">{`Level ${view.level}`}</AppText>
          <AppText variant="totalReward" tone="textAccent">{`${grouped(view.xp)} XP`}</AppText>
          <AppText variant="cardTitle" tone="textSuccess">Confirmed</AppText>
          <ProgressTrack value={view.xp - start} max={end - start} label={`Level ${view.level}, ${grouped(remaining)} XP to level ${next}`} />
          <AppText variant="cardTitle">{`${grouped(remaining)} XP to level ${next}`}</AppText>
          <AppText variant="cardTitle" tone="textAccent">{`+${levelCoins(next)} Coins`}</AppText>
        </View>
        <View style={styles.panel}>
          <View style={styles.line}>
            <Image source={upcoming ? itemIcon(upcoming.id) : SYMBOL_ICONS.expedition} resizeMode="contain" style={styles.cellIcon} accessibilityIgnoresInvertColors />
            <AppText variant="cardTitle" style={styles.grow}>{upcoming ? `Next ${upcoming.slot.toLowerCase()}` : "Next patch"}</AppText>
          </View>
          <AppText variant="cardTitle">{upcoming?.name ?? patch.name}</AppText>
          <AppText variant="caption" tone="textSecondary">{`${grouped(levelXp(upcoming?.level ?? patch.level) - view.xp)} XP left`}</AppText>
        </View>
        <Actions>
          <Button label="View rewards" icon="map" onPress={() => router.push("/profile/level-rewards")} />
        </Actions>
      </PushedScreen>
    );
  }
  return (
    <PushedScreen title="Level progress" testID="level-screen" onBack={back}>
      <CharacterShowcase look={economy.look} backdrop={economy.backdrop} height={195} footInset={30} cell={5.5}>
        <Capsule tone="accent" label={`Level ${view.level}`} style={styles.chip} />
      </CharacterShowcase>
      <View style={styles.line}>
        <AppText variant="totalReward" tone="textAccent" style={styles.grow}>{`${grouped(view.xp)} XP`}</AppText>
        <AppText variant="link" tone="textSuccess">Confirmed</AppText>
      </View>
      <ProgressTrack value={view.xp - start} max={end - start} label={`Level ${view.level}, ${grouped(remaining)} XP to level ${next}`} />
      <View style={styles.line}>
        <AppText variant="cardTitle" style={styles.grow}>{`${grouped(remaining)} XP to level ${next}`}</AppText>
        <AppText variant="link" tone="textAccent">{`+${levelCoins(next)} Coins`}</AppText>
      </View>
      <SectionHead title={coming.length ? "Next equipment" : "Next patch"} />
      <Group>
        {coming.length ? coming.map((item, i) => (
          <RewardRow key={item.id} divided={i > 0} image={itemIcon(item.id)} title={item.name}
            detail={`Level ${item.level} · ${grouped(levelXp(item.level) - view.xp)} XP left`} onPress={() => router.push(`/item/${item.id}`)} />
        )) : (
          <RewardRow image={SYMBOL_ICONS.expedition} title={patch.name} detail={`Level ${patch.level} · ${grouped(levelXp(patch.level) - view.xp)} XP left`} />
        )}
      </Group>
      <AppText variant="caption" tone="textSecondary">Adventure and goal XP both count. Your level stays with you.</AppText>
      <Button label="View all level rewards" icon="map" onPress={() => router.push("/profile/level-rewards")} />
      {view.history.length ? <Button variant="secondary" label="Past rewards" icon="history" onPress={() => router.push("/profile/past-rewards")} /> : null}
    </PushedScreen>
  );
}

export function RoadmapScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const level = view?.level ?? 1;
  const [range, setRange] = useState<"low" | "high">(level >= 40 ? "high" : "low");
  const shown = LEVEL_ITEMS.filter((item) => (range === "low" ? item.level <= 40 : item.level > 40));
  const nextAt = nextLevelReward(level).level;
  const firstPatch = nextLevelReward(Math.max(level, 100)).level;
  const patches = [firstPatch, firstPatch + 25];
  return (
    <PushedScreen title="Reward roadmap" testID="roadmap-screen" onBack={() => router.back()}>
      <Segmented label="Levels" value={range} onChange={setRange} options={[{ value: "low", label: "Levels 1–40" }, { value: "high", label: "Level 41+" }]} />
      {!view ? <ProgressUnavailable what="your levels" /> : (
        <>
          <View>
            {[
              ...shown.map((item) => ({ level: item.level, id: item.id as string | null, name: item.name })),
              ...(range === "high" ? patches.map((at) => ({ level: at, id: null, name: `Expedition ${at}` })) : []),
            ].map((step, i, all) => {
              const isNext = step.level === nextAt;
              return (
                <RewardRow key={step.level} testID={step.id ? `reward-${step.id}` : `patch-${step.level}`} image={step.id ? itemIcon(step.id) : SYMBOL_ICONS.expedition}
                  title={step.name} detail={`Level ${step.level} · ${grouped(levelXp(step.level))} XP`} highlight={isNext}
                  rail={i === 0 ? "first" : i === all.length - 1 ? "last" : "middle"}
                  trailing={step.level <= level ? { text: "Owned", tone: "textSuccess" } : isNext ? { text: "Next", tone: "textAccent" } : { text: "Locked", tone: "textSecondary" }}
                  onPress={step.level <= level ? () => router.push(`/profile/level-reward/${step.level}`)
                    : step.id ? () => router.push(`/item/${step.id}`) : undefined} />
              );
            })}
          </View>
          <AppText variant="caption" tone="textSecondary">
            {range === "low"
              ? "Levels 2–24 pay 5 Coins each, except levels 5 and 10. Those achievements pay 15 and 50 Coins instead. Levels 25–49 pay 8 each."
              : "From level 50, each level pays 10 Coins. After level 100, a new numbered patch arrives every 25 levels."}
          </AppText>
        </>
      )}
    </PushedScreen>
  );
}

export const grantIcon = (grant: Grant) =>
  grant.kind === "item" ? itemIcon(grant.ref)
    : grant.kind === "backdrop" ? BACKDROP_THUMBS[grant.ref]
    : grant.kind === "patch" ? SYMBOL_ICONS.expedition
      : grant.kind === "crest" ? SYMBOL_ICONS.triple_compass
        : SYMBOL_ICONS[grant.ref] ?? SYMBOL_ICONS.expedition;

/** D04 and R06: what the first grant added from earlier play, grouped so a long history stays readable. */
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
  const itemCaption = (id: string) => {
    const level = LEVEL_ITEMS.find((item) => item.id === id)?.level;
    const path = signaturePath(id);
    return level ? `Level ${level}` : path ? PATH_NAMES[path] : catalog(id)?.name ?? id;
  };
  const rows: (Omit<ComponentProps<typeof RewardRow>, "divided"> & { id: string })[] = [
    ...(coins ? [{
      id: "coins", image: COIN, title: "Level rewards", detail: levels.length ? `Levels ${numberRanges(levels)}` : "Level achievements",
      trailing: { text: `+${grouped(coins)} Coins`, tone: "textAccent" as const }, onPress: () => router.push("/profile/wallet"),
    }] : []),
    ...PATHS.flatMap((path) => {
      const honors = history.filter((grant) => grant.ref === path);
      if (!honors.length) return [];
      const days = Math.max(...honors.map((grant) => Number(grant.key.split(":")[1])));
      return [{ id: path, image: SYMBOL_ICONS[path], title: PATH_NAMES[path], detail: `${countLabel(days, "day")} · ${countLabel(honors.length, "reward")}`,
        onPress: () => router.push(`/goals/rewards/${path}`) }];
    }),
    ...history.filter((grant) => grant.kind === "crest").map((grant) => ({ id: grant.key, image: grantIcon(grant), title: honorName(grant.key), detail: "Crest earned" })),
    ...history.filter((grant) => grant.kind === "patch").map((grant) => ({ id: grant.key, image: grantIcon(grant), title: honorName(grant.key), detail: "Patch" })),
    ...history.filter((grant) => grant.kind === "backdrop").map((grant) => ({
      id: grant.key, image: BACKDROP_THUMBS[grant.ref], title: honorName(grant.key), detail: "Backdrop",
      onPress: () => router.push({ pathname: "/profile/customize", params: { section: "backdrops" } }),
    })),
  ];
  return (
    <PushedScreen title="Past rewards" testID="past-rewards-screen" onBack={back}>
      {!view ? <ProgressUnavailable what="your past rewards" /> : !history.length ? (
        <ProgressState testID="past-empty" stage="character" mark="history" title="You’re up to date"
          body="All verified rewards are already in your collection and wallet." action={{ label: "Done", icon: "check", onPress: back }} />
      ) : (
        <>
          <AppText variant="windowHeading" tone="textAccent">From earlier adventures</AppText>
          <AppText variant="body" tone="textSecondary">These rewards are confirmed. Your saved look hasn’t changed.</AppText>
          {rows.length ? (
            <Group>
              {rows.map(({ id, ...row }, i) => <RewardRow key={id} divided={i > 0} {...row} />)}
            </Group>
          ) : null}
          {items.length ? (
            <>
              <SectionHead title={countLabel(items.length, "new item")} />
              <View style={styles.grid}>
                {items.map((grant) => (
                  <Pressable key={grant.key} testID={`past-${grant.ref}`} accessibilityRole="button"
                    accessibilityLabel={`${catalog(grant.ref)?.name ?? grant.ref}, ${itemCaption(grant.ref)}`}
                    onPress={() => {
                      const level = LEVEL_ITEMS.find((item) => item.id === grant.ref)?.level;
                      router.push(level ? `/profile/level-reward/${level}` : `/item/${grant.ref}`);
                    }} style={styles.cell}>
                    <Image source={itemIcon(grant.ref)} resizeMode="contain" style={styles.cellIcon} accessibilityIgnoresInvertColors />
                    <AppText variant="captionStrong" align="center">{itemCaption(grant.ref)}</AppText>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
          {view.unknownLoops ? (
            <View style={styles.panel} testID="unknown-history">
              <AppText variant="cardTitle">Some dates are unknown</AppText>
              <AppText variant="caption" tone="textSecondary">We can’t verify every past loop. Missing dates aren’t counted as failed days.</AppText>
            </View>
          ) : null}
          <Button label="View Coin history" icon="history" onPress={() => router.push("/profile/wallet")} />
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  chip: { position: "absolute", left: 12, top: 12 },
  stacked: { gap: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cell: { width: "31%", flexGrow: 1, maxWidth: "32%", minHeight: 108, alignItems: "center", justifyContent: "center", gap: 8, padding: 8, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  cellIcon: { width: 56, height: 56 },
  panel: { padding: 16, gap: 6, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
});
