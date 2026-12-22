// Level progress, the reward roadmap and past rewards (design/journeys 17, 59, 64, 18, 32).
import { useState } from "react";
import { StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, FlatRow, HeaderIconButton, InfoNotice, ProgressTrack, Segmented, Appear, color } from "../ui";
import { honorName, levelProgress, nextLevelReward, numberRanges } from "./model";
import { LEVEL_ITEMS, PATHS, PATH_NAMES, levelCoins, levelXp, signaturePath, stepName, type Path } from "./rules";
import { ProgressState, ProgressUnavailable } from "./states";
import type { Grant } from "./types";

const COIN = require("../../assets/ui/coin.png");
/** From this text size the level screen stacks its content. */
const LARGE_TYPE = 1.3;

export function LevelProgressScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const { fontScale } = useWindowDimensions();
  const [help, setHelp] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!view) {
    return (
      <PushedScreen title="Level progress" testID="level-screen" onBack={back}>
        <ProgressUnavailable what="your level and rewards" plain />
      </PushedScreen>
    );
  }
  const { start, end, remaining, next } = levelProgress(view.xp, view.level);
  const item = LEVEL_ITEMS.find((entry) => entry.level > view.level);
  const reward = item ?? nextLevelReward(view.level);
  const large = fontScale >= LARGE_TYPE;
  const coins = levelCoins(reward.level);
  const away = `${grouped(remaining)} XP to level ${next}`;
  const detail = [`Level ${reward.level}`, ...(large ? (coins ? [`+${coins} coins`] : []) : [reward.slot])];
  // design/journeys 17 (59 at large text sizes): the scene, the confirmed total, the track, the next reward and
  // the two lists. Large text drops the reward's art and moves its coins into the line under the name.
  return (
    <PushedScreen title={`Level ${view.level}`} testID="level-screen" onBack={back}
      accessory={<HeaderIconButton icon="help" accessibilityLabel="How XP works" onPress={() => setHelp((value) => !value)} />}>
      {help ? (
        <AppText variant="explanation" tone="textSecondary" testID="level-help">
          Adventure and goal XP both count. Your level stays with you.
        </AppText>
      ) : null}
      <View style={styles.scene}>
        <SceneShowcase look={economy.look} backdrop={economy.backdrop} />
      </View>
      <View testID={large ? "level-large" : undefined}>
        <AppText variant="collectedTitle" tone="textAccent" align="center" style={styles.total}>{`${grouped(view.xp)} XP`}</AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.confirmed}>Confirmed</AppText>
      </View>
      <View style={styles.track}>
        <ProgressTrack height={7} value={view.xp - start} max={end - start} label={`Level ${view.level}, ${away}`} />
      </View>
      <AppText variant="levelAway" align="center" style={styles.away}>{away}</AppText>
      <View style={styles.next}>
        {large ? (
          <View testID="level-next" accessible accessibilityLabel={[reward.name, ...detail].join(", ")}>
            <AppText variant="listTitle">{reward.name}</AppText>
            <AppText variant="rowNote" tone="textSecondary">{detail.join("  |  ")}</AppText>
          </View>
        ) : (
          <ArtRow testID="level-next" art={item ? itemIcon(item.id) : SYMBOL_ICONS.expedition} title={reward.name} detail={detail} height={75}
            note={coins ? { label: `+${coins} coins`, tone: "textAccent" } : undefined}
            onPress={item ? () => router.push(`/item/${item.id}`) : undefined} />
        )}
      </View>
      <View style={styles.links}>
        <FlatRow testID="open-roadmap" ruled icon="map" title="Reward roadmap" height={56} onPress={() => router.push("/profile/level-rewards")} />
        {view.history.length ? (
          <View style={styles.pastLink}>
            <FlatRow testID="open-past-rewards" ruled icon="history" title="Past rewards" height={56} onPress={() => router.push("/profile/past-rewards")} />
          </View>
        ) : null}
      </View>
    </PushedScreen>
  );
}

export function RoadmapScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  const level = view?.level ?? 1;
  const [range, setRange] = useState<"low" | "high">(level >= 40 ? "high" : "low");
  const [payouts, setPayouts] = useState(false);
  const shown = LEVEL_ITEMS.filter((item) => (range === "low" ? item.level <= 40 : item.level > 40));
  const nextAt = nextLevelReward(level).level;
  const firstPatch = nextLevelReward(Math.max(level, 100)).level;
  const patches = [firstPatch, firstPatch + 25];
  const steps = [
    ...shown.map((item) => ({ level: item.level, id: item.id as string | null, name: item.name })),
    ...(range === "high" ? patches.map((at) => ({ level: at, id: null, name: `Expedition ${at}` })) : []),
  ];
  // design/journeys 18: 71 pt rows with the level and its XP, Owned or Next, then Coin rewards.
  return (
    <PushedScreen title="Reward roadmap" testID="roadmap-screen" onBack={() => router.back()}>
      <View style={styles.switch}>
        <Segmented label="Levels" value={range} onChange={setRange} options={[{ value: "low", label: "Levels 1–40" }, { value: "high", label: "Level 41+" }]} />
      </View>
      {!view ? <ProgressUnavailable what="your levels" /> : (
        <Appear key={range} style={styles.roadmap}>
          {steps.map((step) => {
            const reached = step.level <= level;
            const isNext = step.level === nextAt;
            const open = reached ? () => router.push(`/profile/level-reward/${step.level}`)
              : step.id ? () => router.push(`/item/${step.id}`) : undefined;
            const state = reached ? "Owned" : isNext ? "Next" : undefined;
            const detail = [`Level ${step.level}`, `${grouped(levelXp(step.level))} XP`];
            return (
              <ArtRow key={step.level} testID={step.id ? `reward-${step.id}` : `patch-${step.level}`}
                art={step.id ? itemIcon(step.id) : SYMBOL_ICONS.expedition} title={step.name} detail={detail} height={71}
                note={state ? { label: state, tone: reached ? "textSuccess" : "textAccent" } : undefined}
                accessibilityLabel={[step.name, ...detail, state ?? "Locked"].join(", ")} onPress={open} />
            );
          })}
          <View style={styles.coinRewards}>
            <FlatRow testID="coin-rewards" ruled icon="coins" title="Coin rewards" height={56} expanded={payouts} onPress={() => setPayouts((value) => !value)} />
          </View>
          {payouts ? (
            <Appear rise={-6}>
              <AppText variant="explanation" tone="textSecondary" testID="coin-rewards-detail" style={styles.payouts}>
                {range === "low"
                  ? "Levels 2–24 pay 5 Coins each, except levels 5 and 10. Those achievements pay 15 and 50 Coins instead. Levels 25–49 pay 8 each."
                  : "From level 50, each level pays 10 Coins. After level 100, a new numbered patch arrives every 25 levels."}
              </AppText>
            </Appear>
          ) : null}
        </Appear>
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
    <PushedScreen title="Past rewards" testID="past-rewards-screen" onBack={back}>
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
            {items.map((grant) => {
              const level = LEVEL_ITEMS.find((item) => item.id === grant.ref)?.level;
              return row(grant.ref, itemIcon(grant.ref), catalog(grant.ref)?.name ?? grant.ref, itemSource(grant.ref),
                () => router.push(level ? `/profile/level-reward/${level}` : `/item/${grant.ref}`));
            })}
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
  // design/journeys 17: the scene at 120, the total at 355, "Confirmed" 407, the track 460, the line 475, the
  // reward row 523, the lists 608 and 665.
  scene: { marginTop: 7 },
  total: { marginTop: 7 },
  confirmed: { marginTop: 2, lineHeight: 30 },
  track: { marginTop: 13, marginHorizontal: 2 },
  away: { marginTop: -3, lineHeight: 42 },
  next: { marginTop: -5 },
  links: { marginTop: 1 },
  pastLink: { marginTop: 1 },
  // design/journeys 18: the switch at 113, rows of 71 from 174, Coin rewards at 672.
  switch: { marginTop: 0, marginHorizontal: -2 },
  roadmap: { marginTop: 7 },
  coinRewards: { marginTop: 1 },
  payouts: { marginTop: 12 },
  // design/journeys 32: the head at 137, rows of 86 from 194, the notice at 504.
  earlier: { marginTop: 24, lineHeight: 29 },
  pastRows: { marginTop: 18 },
  notice: { marginTop: 42 },
});
