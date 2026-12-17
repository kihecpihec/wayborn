// D06: one reached level again. A replay shows what was already granted: it pays nothing and gives no haptic.
import { useState } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { SLOT_LABELS } from "../economy/model";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, Capsule, FlatRow, Rule, useReduceMotion } from "../ui";
import { entranceLead, levelStory, levelUnlock } from "./model";
import { Actions, ItemStage, Reveal } from "./parts";
import { LEVEL_ITEMS, levelCoins } from "./rules";
import { ProgressUnavailable } from "./states";

const COIN = require("../../assets/ui/coin.png");
const art = (source: ImageSourcePropType) => <Image source={source} resizeMode="contain" style={{ width: 40, height: 40 }} accessibilityIgnoresInvertColors />;

export function LevelReplayScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const reduce = useReduceMotion();
  const level = Number(useLocalSearchParams<{ level: string }>().level);
  const [replay, setReplay] = useState(0);
  const view = economy.progression;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const item = LEVEL_ITEMS.find((entry) => entry.level === level);
  const grant = view ? levelUnlock(level, view.unlocks) : undefined;
  if (!view || level > view.level || (!item && !grant)) {
    return (
      <PushedScreen title={`Level ${level || ""}`} testID="level-replay-screen" onBack={back}>
        {!view ? <ProgressUnavailable what="your levels" /> : <AppText variant="body" tone="textSecondary">This level has no reward to show yet.</AppText>}
      </PushedScreen>
    );
  }
  const id = item?.id;
  const slot = id ? (economy.state?.catalog.find((entry) => entry.id === id)?.slot ?? "outfit") : null;
  const preview = id && slot ? { ...economy.look, [slot]: id } : null;
  const name = item?.name ?? `Expedition ${level} patch`;
  const coins = levelCoins(level);
  return (
    <PushedScreen title={`Level ${level}`} testID="level-replay-screen" onBack={back}>
      <View>
        {preview ? (
          <SceneShowcase bleed look={preview} backdrop={economy.backdrop}
            entrance={entranceLead(preview, view.appearance, id)} replay={replay}>
            <Capsule tone="accent" label="Preview" style={{ position: "absolute", left: 20, top: 16 }} />
          </SceneShowcase>
        ) : (
          <ItemStage images={[SYMBOL_ICONS.expedition]} backdrop={economy.backdrop} height={195} label={name} />
        )}
        <Reveal key={replay} />
      </View>
      <AppText variant="sheetTitle" tone="textAccent" accessibilityRole="header">{name}</AppText>
      <AppText variant="body" tone="textSecondary">{levelStory(level, grant)}</AppText>
      <View testID="level-replay-rewards">
        <Rule />
        {coins ? <FlatRow leading={art(COIN)} title={`${coins} Coins`} detail="Already in your wallet" /> : null}
        <FlatRow leading={art(id ? itemIcon(id) : SYMBOL_ICONS.expedition)} title={slot ? SLOT_LABELS[slot] : "Patch"}
          detail="Already in your collection" onPress={id ? () => router.push(`/item/${id}`) : () => router.push("/profile/collection")} />
      </View>
      {reduce ? null : <Actions><Button label="Replay celebration" icon="retry" onPress={() => setReplay((n) => n + 1)} /></Actions>}
    </PushedScreen>
  );
}
