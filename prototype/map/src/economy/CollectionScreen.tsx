// COS-02 Collection: every catalog item with its owned state.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { HonorsSection } from "../progression/Honors";
import { SectionHead } from "../progression/parts";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, ItemTile, Segmented, color } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, SLOTS, itemState } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem, CosmeticSlot } from "./types";

export type Filter = "all" | CosmeticSlot;
export const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...SLOTS.map((value) => ({ value, label: SLOT_LABELS[value] })),
];

export function rows<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));
}

export function CollectionScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const [filter, setFilter] = useState<Filter>("all");
  const [section, setSection] = useState<"equipment" | "honors">("equipment");
  const catalog = economy.state?.catalog ?? [];
  const levelItems = catalog.filter((item) => item.source === "level" || item.id === "ranger_coat" && !!economy.progression);
  const masteryItems = catalog.filter((item) => item.source === "mastery");
  const grouped = new Set([...levelItems, ...masteryItems].map((item) => item.id));
  const shown = catalog.filter((item) => !grouped.has(item.id) && (filter === "all" || item.slot === filter));
  const have = catalog.filter((item) => economy.owned.has(item.id)).length;

  const tile = (item: CatalogItem) => {
    const state = itemState(item, economy.owned, economy.look);
    const acquired = economy.state?.inventory.find((entry) => entry.itemId === item.id)?.source;
    return (
      <ItemTile
        key={item.id}
        testID={`item-${item.id}`}
        source={itemIcon(item.id)}
        name={item.name}
        state={state === "for_sale" ? "locked" : state}
        caption={
          state === "equipped"
            ? "Equipped"
            : state === "owned"
              ? acquired === "season" ? "Season reward" : acquired === "purchase"
                ? "Purchased"
                : acquired === "achievement"
                  ? "Unlocked"
                  : "Owned"
              : state === "locked"
                ? item.source === "level" || item.source === "mastery" ? "Locked" : "Achievement"
                : "In shop"
        }
        onPress={() => router.push(`/item/${item.id}`)}
      />
    );
  };

  const grid = (items: readonly CatalogItem[]) =>
    rows(items, 3).map((row) => (
      <View key={row[0].id} style={styles.row}>
        {row.map(tile)}
        {Array.from({ length: 3 - row.length }, (_, i) => (
          <View key={i} style={styles.spacer} />
        ))}
      </View>
    ));

  return (
    <PushedScreen
      title="Collection"
      testID="collection-screen"
      onBack={() => router.back()}
      accessory={
        economy.state && !economy.progression ? (
          <AppText variant="profileLevel" tone="textAccent" testID="collection-count">{`${have} / ${catalog.length}`}</AppText>
        ) : undefined
      }
    >
      {economy.progression ? (
        <Segmented label="Collection section" options={[{ value: "equipment", label: "Equipment" }, { value: "honors", label: "Honors" }]} value={section} onChange={setSection} />
      ) : null}
      {!economy.state ? (
        <OfflineNotice />
      ) : section === "honors" && economy.progression ? (
        <HonorsSection />
      ) : (
        <>
          {economy.progression ? null : (
            <View style={styles.pips} accessibilityElementsHidden>
              {catalog.map((item, i) => (
                <View key={item.id} style={[styles.pip, i < have && styles.pipOn]} />
              ))}
            </View>
          )}
          {economy.progression ? (
            <>
              <SectionHead title="Level rewards" action="Roadmap" onPress={() => router.push("/profile/level-rewards")} />
              {grid(levelItems)}
              <SectionHead title="Mastery" action="View paths" onPress={() => router.push("/goals")} />
              {grid(masteryItems)}
              <SectionHead title="More equipment" />
            </>
          ) : null}
          <Segmented label="Item type" options={FILTERS} value={filter} onChange={setFilter} />
          {grid(shown)}
          <View style={styles.actions}>
            <Button label="Customize" icon="shirt" onPress={() => router.push("/profile/customize")} style={styles.spacer} />
            <Button variant="secondary" label="Shop" onPress={() => router.push("/profile/shop")} />
          </View>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  pips: { flexDirection: "row", gap: 4 },
  pip: { flex: 1, height: 8, borderRadius: 4, backgroundColor: color.progressTrack },
  pipOn: { backgroundColor: color.accent },
  row: { flexDirection: "row", gap: 16 },
  spacer: { flex: 1 },
  actions: { flexDirection: "row", gap: 12, marginTop: 12 },
});
