// Everything that isn't sold, tried on in the tent (design/places shop 25 to 27): gear from a level, a path, an achievement or a
// season, what you set out with, and the Founder's Crown. The server confirms what
// is owned and what is worn; a failed save leaves the saved look as it is.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { miniSprite } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { PlaceRow, campGround } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { tentArt } from "../places/Tent";
import { entranceLead, levelStory, levelUnlock } from "../progression/model";
import { LEVEL_ITEMS, PATH_NAMES, signaturePath } from "../progression/rules";
import { CollectionStale } from "../progression/states";
import { AppText, Button, Rule, haptics, placeThemes, places } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS } from "./model";
import { outOfDate } from "./stall";
import type { CatalogItem } from "./types";

const gearLevel = (id: string) => LEVEL_ITEMS.find((entry) => entry.id === id)?.level;
const FROM: Partial<Record<CatalogItem["source"], string>> = { founder: "Founder reward", season: "Season reward", achievement: "Achievement" };

export function GearScreen({ item, onBack }: { item: CatalogItem; onBack: () => void }) {
  const router = useRouter();
  const economy = useEconomy();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);
  const level = gearLevel(item.id);
  const path = signaturePath(item.id);
  const owned = economy.owned.has(item.id);
  const worn = economy.look[item.slot] === item.id;
  const look = { ...economy.look, [item.slot]: item.id };

  if (stale)
    return (
      <PushedScreen place="camp" title={item.name} testID="item-sheet" onBack={onBack}>
        <CollectionStale onRefreshed={() => setStale(false)} />
      </PushedScreen>
    );

  const wear = async () => {
    setSaving(true);
    setFailed(false);
    const result = await economy.equip(look);
    setSaving(false);
    if (result?.status === "ok") return haptics.confirmed();
    haptics.failure();
    if (outOfDate(result)) setStale(true);
    else setFailed(true);
  };

  const kind = [path ? "Signature" : SLOT_LABELS[item.slot], level ? `Level ${level}` : path ? PATH_NAMES[path] : FROM[item.source]].filter(Boolean);
  const state = worn ? "Wearing" : owned ? "Owned" : "Locked";
  // SHOWCASE-13: how a level's reward arrived, only as far as its grant records it.
  const story = owned && level && economy.progression ? levelStory(level, levelUnlock(level, economy.progression.unlocks)) : null;
  return (
    <PlaceScreen testID="item-sheet" place="camp" headerPlace="camp" ground={campGround} header={<PlaceNavHeader title={item.name} onBack={onBack} />}
      art={tentArt({ look, anchor: 100, entrance: entranceLead(look, economy.progression?.appearance, item.id) })}>
      {(bottom) => (
        <UnderScene from={440} headerEnd={100} bottom={bottom}>
          <View style={styles.what} testID={owned ? "item-owned" : "item-on-map"} accessible accessibilityLabel={[`On the map, ${[...kind, state].join(", ")}`, story].filter(Boolean).join(". ")}>
            <View style={styles.map}>
              <Image source={miniSprite(look)} resizeMode="contain" accessibilityIgnoresInvertColors style={[styles.mini, pixelated]} />
            </View>
            <View style={styles.grow}>
              <AppText variant="gearTitle">On the map</AppText>
              <AppText variant="stripLine" tone="textSecondary">{kind.join("  ·  ")}</AppText>
            </View>
            <AppText variant="rowTitle" tone={owned ? "textSuccess" : "textSecondary"}>{state}</AppText>
          </View>
          <Rule style={styles.rule} />
          <AppText variant="gearLine" testID={item.source === "founder" ? "founder-reward" : owned ? undefined : "item-locked"} style={styles.story}>
            {item.source === "founder" ? "Yours to keep. Not sold in the shop." : item.description}
          </AppText>
          {path && owned ? (
            <View style={styles.colors}>
              <PlaceRow icon="sparkles" title="Colors and entrance" rule={false} onPress={() => router.push(`/profile/signature/${item.id}`)} />
            </View>
          ) : null}
          {failed ? (
            <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" variant="placeLine" tone="textDanger" style={styles.failed}>
              Couldn’t save. Your saved look hasn’t changed.
            </AppText>
          ) : null}
          <View style={styles.actions}>
            {!owned && path ? (
              <Button label="View mastery" icon="award" onPress={() => router.push(`/goals/mastery/${path}`)} style={styles.action} />
            ) : !owned ? (
              <Button variant="secondary" label={level ? `Reach level ${level}` : (item.unlockHint ?? "Locked")} icon="lock" disabled onPress={() => {}} style={[styles.action, styles.still]} />
            ) : worn ? (
              <Button variant="secondary" testID="save-item" label="You’re wearing it" icon="check" disabled onPress={() => {}} style={[styles.action, styles.still]} />
            ) : (
              <Button testID="save-item" label="Wear it now" icon="shirt" loading={saving} disabled={economy.status !== "ready"} onPress={() => void wear()} style={styles.action} />
            )}
          </View>
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

// design/places shop 25: "On the map" at 440, the rule 502, the description 518, Colors and entrance 584, the button 684.
const styles = StyleSheet.create({
  what: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  map: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: places.mapGrass },
  mini: { width: 36, height: 42 },
  grow: { flex: 1, gap: 1 },
  rule: { marginTop: 14 },
  story: { marginTop: 15, minHeight: 46 },
  colors: { marginTop: 20 },
  failed: { marginTop: 16 },
  actions: { marginTop: "auto", paddingTop: 16 },
  action: { minHeight: 50 },
  /** Says why there is nothing to press, at full strength. */
  still: { opacity: 1, backgroundColor: placeThemes.camp.surface },
});
