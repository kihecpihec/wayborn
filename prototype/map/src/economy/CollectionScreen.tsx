// COS-02 Collection (design/simplicity 23): a few level rewards, then the ways into the whole catalog. "Mastery gear"
// and "More equipment" open this screen again with the rest of it, its counts, filters and recent acquisitions.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { HonorsSection } from "../progression/Honors";
import { LEVEL_ITEMS, PATH_NAMES, signaturePath } from "../progression/rules";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, FlatRow, Rule, Segmented, haptics } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, SLOTS, itemState } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem, CosmeticSlot } from "./types";

export type Filter = "all" | CosmeticSlot;
export const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...SLOTS.map((value) => ({ value, label: SLOT_LABELS[value] })),
];

export function CollectionScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const [filter, setFilter] = useState<Filter>("all");
  const [section, setSection] = useState<"equipment" | "honors">("equipment");
  const catalog = economy.state?.catalog ?? [];
  const levelOf = (id: string) => LEVEL_ITEMS.find((entry) => entry.id === id)?.level;
  const levelItems = catalog
    .filter((item) => item.source === "level" || item.id === "ranger_coat" && !!economy.progression)
    .sort((a, b) => (levelOf(a.id) ?? 0) - (levelOf(b.id) ?? 0));
  const masteryItems = catalog.filter((item) => item.source === "mastery");
  const grouped = new Set(economy.progression ? [...levelItems, ...masteryItems].map((item) => item.id) : []);
  const others = catalog.filter((item) => !grouped.has(item.id) && (filter === "all" || item.slot === filter));
  const have = catalog.filter((item) => economy.owned.has(item.id)).length;
  const recent = [...(economy.state?.inventory ?? [])]
    .sort((a, b) => b.acquiredAt - a.acquiredAt)
    .flatMap((entry) => catalog.find((item) => item.id === entry.itemId) ?? [])
    .slice(0, 3);

  // The last few level rewards reached and the next few ahead.
  const reached = levelItems.filter((item) => economy.owned.has(item.id));
  const ahead = levelItems.filter((item) => !economy.owned.has(item.id));
  const nextCount = Math.min(ahead.length, 6 - Math.min(reached.length, 3));
  const window = [...reached.slice(Math.max(0, reached.length - (6 - nextCount))), ...ahead.slice(0, nextCount)];

  const caption = (item: CatalogItem) => {
    const state = itemState(item, economy.owned, economy.look);
    const acquired = economy.state?.inventory.find((entry) => entry.itemId === item.id)?.source;
    if (state === "equipped") return "Equipped";
    if (state === "owned") {
      return acquired === "season" ? "Season reward" : acquired === "purchase" ? "Purchased" : acquired === "achievement" ? "Unlocked" : "Owned";
    }
    if (state === "for_sale") return "In shop";
    const level = levelOf(item.id);
    const path = signaturePath(item.id);
    if (economy.progression && level) return `Level ${level}`;
    if (economy.progression && path) return `${PATH_NAMES[path]} day 20`;
    return item.source === "level" || item.source === "mastery" ? "Locked" : "Achievement";
  };

  const tile = (item: CatalogItem, prefix = "item") => {
    const note = caption(item);
    return (
      <Pressable
        key={item.id}
        testID={`${prefix}-${item.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${note}`}
        onPress={() => {
          haptics.selection();
          router.push(`/item/${item.id}`);
        }}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      >
        <Image source={itemIcon(item.id)} resizeMode="contain" style={styles.art} accessibilityIgnoresInvertColors />
        <AppText variant="linkSmall" align="center" numberOfLines={2} style={styles.name} chrome>{item.name}</AppText>
        <AppText variant="chip" align="center" tone={economy.owned.has(item.id) ? "textSuccess" : "textSecondary"} chrome>{note}</AppText>
      </Pressable>
    );
  };
  const grid = (items: readonly CatalogItem[], prefix?: string) => <View style={styles.grid}>{items.map((item) => tile(item, prefix))}</View>;

  const open = (next: "mastery" | "more") => router.push({ pathname: "/profile/collection", params: { view: next } });
  // Without progression there are no level or mastery groups: the first screen lists the whole catalog.
  const whole = view === "more" || !!economy.state && !economy.progression;
  const title = view === "mastery" ? "Mastery gear" : view === "more" ? "More equipment" : "Collection";

  return (
    <PushedScreen
      title={title}
      testID={view ? `collection-${view}-screen` : "collection-screen"}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/profile"))}
      accessory={
        economy.state && whole ? (
          <AppText variant="profileLevel" tone="textAccent" testID="collection-count">{`${have} / ${catalog.length}`}</AppText>
        ) : undefined
      }
    >
      {economy.progression && !view ? (
        <View style={styles.sections}>
          <Segmented label="Collection section" options={[{ value: "equipment", label: "Equipment" }, { value: "honors", label: "Honors" }]} value={section} onChange={setSection} />
        </View>
      ) : null}
      {!economy.state ? (
        <OfflineNotice />
      ) : !view && section === "honors" && economy.progression ? (
        <HonorsSection />
      ) : view === "mastery" ? (
        <>
          {grid(masteryItems)}
          <Rule />
          <FlatRow testID="open-mastery-paths" icon="compass" title="View mastery" height={58}
            onPress={() => router.push({ pathname: "/goals", params: { section: "mastery" } })} />
        </>
      ) : whole ? (
        <>
          {recent.length ? (
            <View testID="recently-collected" style={styles.block}>
              <BlockHead title="Recently collected" />
              {grid(recent, "recent")}
            </View>
          ) : null}
          <Segmented label="Item type" options={FILTERS} value={filter} onChange={setFilter} />
          {grid(others)}
          <Rule />
          <FlatRow testID="open-shop" icon="shop" title="Shop" height={58} onPress={() => router.push("/profile/shop")} />
        </>
      ) : (
        <>
          <View style={styles.levelHead}>
            <BlockHead title="Level rewards" />
          </View>
          {grid(window)}
          <View style={styles.links}>
            <Rule style={styles.linksRule} />
            <FlatRow testID="open-level-rewards" icon="map" title="All level rewards" height={58} onPress={() => router.push("/profile/level-rewards")} />
            <FlatRow testID="open-mastery-gear" icon="compass" title="Mastery gear" height={58} onPress={() => open("mastery")} />
            <FlatRow testID="open-more-equipment" icon="backpack" title="More equipment" height={58} onPress={() => open("more")} />
            <FlatRow testID="open-shop" icon="shop" title="Shop" height={58} onPress={() => router.push("/profile/shop")} />
          </View>
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  // Offsets from design/simplicity 23.
  sections: { marginTop: -5 },
  levelHead: { marginTop: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-start", columnGap: 5, rowGap: 9, marginHorizontal: -3 },
  tile: { width: "32%", alignItems: "center" },
  art: { width: 78, height: 78 },
  name: { marginTop: -1 },
  links: { marginTop: 17 },
  linksRule: { marginBottom: 5 },
  pressed: { opacity: 0.82 },
});
