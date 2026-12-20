// D06: one reached level again (design/journeys P01). A replay shows what was already granted: it pays nothing and
// gives no haptic.
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { SLOT_LABELS, grouped } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, Button, color } from "../ui";
import { entranceLead, levelStory, levelUnlock } from "./model";
import { ItemStage } from "./parts";
import { LEVEL_ITEMS, levelXp } from "./rules";
import { ProgressUnavailable } from "./states";

export function LevelReplayScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const level = Number(useLocalSearchParams<{ level: string }>().level);
  const view = economy.progression;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const item = LEVEL_ITEMS.find((entry) => entry.level === level);
  const grant = view ? levelUnlock(level, view.unlocks) : undefined;
  if (!view || level > view.level || (!item && !grant)) {
    return (
      <PushedScreen title={`Level ${level || ""} reward`} testID="level-replay-screen" onBack={back}>
        {!view ? <ProgressUnavailable what="your levels" /> : <AppText variant="body" tone="textSecondary">This level has no reward to show yet.</AppText>}
      </PushedScreen>
    );
  }
  const id = item?.id;
  const slot = id ? (economy.state?.catalog.find((entry) => entry.id === id)?.slot ?? "outfit") : null;
  const preview = id && slot ? { ...economy.look, [slot]: id } : null;
  const name = item?.name ?? `Expedition ${level} patch`;
  const meta = [`Level ${level}`, `${grouped(levelXp(level))} XP`];
  const collection = () => router.push({ pathname: "/profile/collection", params: { section: "honors" } });
  // design/journeys P01: the reward worn in the saved scene, its name, the level and its XP, what it unlocked, and
  // Try it on. The entrance plays once when the screen opens.
  return (
    <PushedScreen title={`Level ${level} reward`} testID="level-replay-screen" onBack={back}>
      <View style={styles.stage}>
        {preview ? (
          <SceneShowcase bleed look={preview} backdrop={economy.backdrop} entrance={entranceLead(preview, view.appearance, id)} />
        ) : (
          <ItemStage images={[SYMBOL_ICONS.expedition]} backdrop={economy.backdrop} height={244} label={name} />
        )}
      </View>
      <AppText variant="rewardName" align="center" accessibilityRole="header" style={styles.name}>{name}</AppText>
      <View style={styles.meta} accessible accessibilityLabel={`${meta.join(", ")}. ${levelStory(level, grant)}`}>
        {meta.map((part, i) => (
          <View key={part} style={styles.metaPart}>
            {i > 0 ? <View style={styles.metaRule} /> : null}
            <AppText variant="explanation" tone="textSecondary">{part}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.unlocked} testID="level-replay-rewards">
        <ArtRow art={id ? itemIcon(id) : SYMBOL_ICONS.expedition} title={`${slot ? SLOT_LABELS[slot] : "Patch"} unlocked`}
          detail="In your collection" note={{ label: "Owned", tone: "textSuccess" }} height={76}
          onPress={id ? () => router.push(`/item/${id}`) : collection} />
      </View>
      <View style={styles.action}>
        {id ? <Button label="Try it on" icon="shirt" onPress={() => router.push(`/item/${id}`)} />
          : <Button label="View collection" icon="award" onPress={collection} />}
      </View>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/journeys P01: the scene at 126, the name 406, the level line 454, the row 528, the button 671.
  stage: { marginTop: 15 },
  name: { marginTop: 24 },
  meta: { flexDirection: "row", justifyContent: "center", alignItems: "center", height: 40, marginTop: -4 },
  metaPart: { flexDirection: "row", alignItems: "center" },
  metaRule: { width: 1, height: 15, marginHorizontal: 10, backgroundColor: color.textSecondary, opacity: 0.52 },
  unlocked: { marginTop: 24 },
  action: { marginTop: "auto", marginBottom: -2 },
});
