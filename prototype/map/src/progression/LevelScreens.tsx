// Level progress, the reward roadmap and past rewards (design/simplicity 17, 18, 32, 59, 64).
import { useState } from "react";
import { Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { grouped } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, FlatRow, GlassRoundButton, Icon, ProgressTrack, Rule, Segmented, color } from "../ui";
import { honorName, levelProgress, nextLevelReward, numberRanges } from "./model";
import { LEVEL_ITEMS, PATHS, PATH_NAMES, levelCoins, levelXp, signaturePath, stepName, type Path } from "./rules";
import { ProgressState, ProgressUnavailable } from "./states";
import type { Grant } from "./types";

const COIN = require("../../assets/ui/coin.png");
/** From this text size the level screen stacks its content. */
const LARGE_TYPE = 1.3;

/** A 50 pt row picture whose text column starts at x 80, as drawn. */
const art = (source: ImageSourcePropType) => <Image source={source} resizeMode="contain" style={styles.art} accessibilityIgnoresInvertColors />;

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
  const patch = nextLevelReward(view.level);
  const large = fontScale >= LARGE_TYPE;
  const coins = levelCoins(next);
  const away = `${grouped(remaining)} XP to level ${next}`;
  return (
    <PushedScreen title={`Level ${view.level}`} testID="level-screen" onBack={back}
      accessory={<GlassRoundButton icon="help" accessibilityLabel="How XP works" onPress={() => setHelp((value) => !value)} />}>
      {help ? (
        <AppText variant="fieldValue" tone="textSecondary" testID="level-help">
          Adventure and goal XP both count. Your level stays with you.
        </AppText>
      ) : null}
      <SceneShowcase look={economy.look} backdrop={economy.backdrop} />
      <View style={[styles.total, styles.xpLine, large && styles.stacked]} testID={large ? "level-large" : undefined}>
        <AppText variant="profileName" tone="textAccent">{`${grouped(view.xp)} XP`}</AppText>
        <AppText variant="linkSmall" tone="textSuccess">Confirmed</AppText>
      </View>
      <View style={styles.track}>
        <ProgressTrack value={view.xp - start} max={end - start} label={`Level ${view.level}, ${away}`} />
      </View>
      <View style={[styles.total, styles.awayLine]}>
        <AppText variant={large ? "primaryButton" : "fieldValue"} tone={large ? "textPrimary" : "textSecondary"}>{away}</AppText>
        {!large && coins ? <AppText variant="pairValue" tone="textAccent">{`+${coins} coins`}</AppText> : null}
      </View>
      <View style={styles.next}>
        {item ? (
          <FlatRow testID="level-next" leading={art(itemIcon(item.id))} title={item.name}
            detail={large ? `Level ${item.level}` : `Level ${item.level} · ${item.slot}`} height={72}
            onPress={() => router.push(`/item/${item.id}`)} />
        ) : (
          <FlatRow testID="level-next" leading={art(SYMBOL_ICONS.expedition)} title={patch.name} detail={`Level ${patch.level}`} height={72} />
        )}
        {large && coins ? <AppText variant="link" tone="textAccent">{`+${coins} coins`}</AppText> : null}
      </View>
      <View style={styles.links}>
        <Rule style={styles.linksRule} />
        <FlatRow testID="open-roadmap" icon="map" title="Reward roadmap" height={66} onPress={() => router.push("/profile/level-rewards")} />
        {view.history.length ? <FlatRow testID="open-past-rewards" icon="history" title="Past rewards" height={66} onPress={() => router.push("/profile/past-rewards")} /> : null}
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
  return (
    <PushedScreen title="Reward roadmap" testID="roadmap-screen" onBack={() => router.back()}>
      <Segmented label="Levels" value={range} onChange={setRange} options={[{ value: "low", label: "Levels 1–40" }, { value: "high", label: "Level 41+" }]} />
      {!view ? <ProgressUnavailable what="your levels" /> : (
        <View>
          {steps.map((step) => {
            const reached = step.level <= level;
            const isNext = step.level === nextAt;
            const open = reached ? () => router.push(`/profile/level-reward/${step.level}`)
              : step.id ? () => router.push(`/item/${step.id}`) : undefined;
            const state = reached ? "Owned" : isNext ? "Next" : undefined;
            const detail = `Level ${step.level} · ${grouped(levelXp(step.level))} XP`;
            return (
              <FlatRow key={step.level} testID={step.id ? `reward-${step.id}` : `patch-${step.level}`}
                leading={art(step.id ? itemIcon(step.id) : SYMBOL_ICONS.expedition)} title={step.name} detail={detail}
                value={state} valueTone={reached ? "textSuccess" : "textAccent"} height={69}
                accessibilityLabel={[step.name, detail, state ?? "Locked"].join(", ")} onPress={open} />
            );
          })}
          <View style={styles.coinRewards}>
            <FlatRow testID="coin-rewards" icon="help" title="Coin rewards" height={64} onPress={() => setPayouts((value) => !value)} />
          </View>
          {payouts ? (
            <AppText variant="fieldValue" tone="textSecondary" testID="coin-rewards-detail">
              {range === "low"
                ? "Levels 2–24 pay 5 Coins each, except levels 5 and 10. Those achievements pay 15 and 50 Coins instead. Levels 25–49 pay 8 each."
                : "From level 50, each level pays 10 Coins. After level 100, a new numbered patch arrives every 25 levels."}
            </AppText>
          ) : null}
        </View>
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
  const row = (id: string, image: ImageSourcePropType, title: string, detail: string, onPress?: () => void) => (
    <FlatRow key={id} testID={`past-${id}`} leading={art(image)} title={title} detail={detail} onPress={onPress} chevron={false} height={82} />
  );
  return (
    <PushedScreen title="Past rewards" testID="past-rewards-screen" onBack={back}>
      {!view ? <ProgressUnavailable what="your past rewards" /> : !history.length ? (
        <ProgressState testID="past-empty" stage="character" mark="history" title="You’re up to date"
          body="All verified rewards are already in your collection and wallet." action={{ label: "Done", icon: "check", onPress: back }} />
      ) : (
        <>
          <AppText variant="goalLevel" accessibilityRole="header" style={styles.earlier}>Earlier adventures</AppText>
          <View style={styles.pastRows}>
            {coins ? row("coins", COIN, levels.length ? `${levels.length === 1 ? "Level" : "Levels"} ${numberRanges(levels)}` : "Level achievements",
              `+${grouped(coins)} coins`, () => router.push("/profile/wallet")) : null}
            {PATHS.map((path) => {
              const honors = history.filter((grant) => grant.ref === path);
              if (!honors.length) return null;
              const days = Math.max(...honors.map((grant) => Number(grant.key.split(":")[1])));
              return row(path, SYMBOL_ICONS[path], PATH_NAMES[path], `${days} ${days === 1 ? "day" : "days"} · ${earned(path, honors.map((grant) => grant.key))}`,
                () => router.push(`/goals/rewards/${path}`));
            })}
            {history.filter((grant) => grant.kind === "crest").map((grant) => row(grant.key, grantIcon(grant) as ImageSourcePropType, honorName(grant.key), "Crest earned"))}
            {history.filter((grant) => grant.kind === "patch").map((grant) => row(grant.key, grantIcon(grant) as ImageSourcePropType, honorName(grant.key), "Patch"))}
            {items.map((grant) => {
              const level = LEVEL_ITEMS.find((item) => item.id === grant.ref)?.level;
              return row(grant.ref, itemIcon(grant.ref), catalog(grant.ref)?.name ?? grant.ref, itemSource(grant.ref),
                () => router.push(level ? `/profile/level-reward/${level}` : `/item/${grant.ref}`));
            })}
            {history.filter((grant) => grant.kind === "backdrop").map((grant) => row(grant.key, BACKDROP_THUMBS[grant.ref] as ImageSourcePropType, honorName(grant.key), "Backdrop",
              () => router.push({ pathname: "/profile/customize", params: { section: "backdrops" } })))}
          </View>
          {view.unknownLoops ? (
            <>
              <Rule />
              <View style={styles.info} testID="unknown-history">
                <Icon name="info" size={20} color={color.textSecondary} />
                <AppText variant="paragraph" tone="textSecondary" style={styles.grow}>Some earlier loops have no record. Only verified days count.</AppText>
              </View>
            </>
          ) : null}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  art: { width: 50, height: 50, marginHorizontal: -3 },
  xpLine: { marginTop: 15 },
  track: { marginTop: 11 },
  awayLine: { marginTop: 8 },
  next: { marginTop: 12 },
  links: { marginTop: 8 },
  linksRule: { marginBottom: 9 },
  coinRewards: { marginTop: 10 },
  earlier: { marginTop: 20 },
  pastRows: { marginTop: 20 },
  total: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  stacked: { flexDirection: "column", alignItems: "flex-start" },
  info: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
});
