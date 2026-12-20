// Collection (design/journeys 23, 24, P10, P11): the level rewards around your level, then the ways into the rest of the
// catalog. "Mastery gear" and "More equipment" open this screen again with that part of it. Ownership is the server's.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon, largeSprite } from "../avatar/sprites";
import { HonorsSection } from "../progression/Honors";
import { LEVEL_ITEMS, PATHS, PATH_NAMES, SIGNATURES, signaturePath, type Path } from "../progression/rules";
import { PushedScreen } from "../navigation/TabScreen";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AppText, ArtRow, BlockHead, FlatRow, LandscapeHero, Segmented } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, SLOTS, grouped, itemState } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem, CosmeticSlot } from "./types";

export type Filter = "all" | CosmeticSlot;
export const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...SLOTS.map((value) => ({ value, label: SLOT_LABELS[value] })),
];

const pixelated = { imageRendering: "pixelated" } as object;
type Note = { label: string; tone: "textSecondary" | "textSuccess" | "textAccent" };

/** A path's next piece of gear (design/journeys P10): its signature item at 20 days, then its palette at 50. */
function nextGear(path: Path, days: number) {
  const signature = SIGNATURES[path];
  if (days < 20) return { path, name: signature.name, art: itemIcon(signature.item), target: 20, days };
  if (days < 50) return { path, name: `${signature.paletteName} palette`, art: itemIcon(signature.palette), target: 50, days };
  return { path, name: signature.name, art: itemIcon(signature.item), target: null, days };
}

export function CollectionScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { view, section: opened } = useLocalSearchParams<{ view?: string; section?: string }>();
  // A path's honors (design/journeys 15) open the Honors section directly.
  const [section, setSection] = useState<"equipment" | "honors">(opened === "honors" ? "honors" : "equipment");
  const catalog = economy.state?.catalog ?? [];
  const levelOf = (id: string) => LEVEL_ITEMS.find((entry) => entry.id === id)?.level;
  const levelItems = catalog
    .filter((item) => item.source === "level" || item.id === "ranger_coat" && !!economy.progression)
    .sort((a, b) => (levelOf(a.id) ?? 0) - (levelOf(b.id) ?? 0));
  const masteryItems = catalog.filter((item) => item.source === "mastery");
  const grouped_ = new Set(economy.progression ? [...levelItems, ...masteryItems].map((item) => item.id) : []);
  // design/journeys P11: what you own first, then what the shop sells by price, then the rest.
  const order = (item: CatalogItem) => (economy.owned.has(item.id) ? 0 : item.price !== null ? 1 : 2);
  const others = catalog
    .filter((item) => !grouped_.has(item.id))
    .sort((a, b) => order(a) - order(b) || (order(a) === 1 ? (a.price ?? 0) - (b.price ?? 0) : 0));
  const have = catalog.filter((item) => economy.owned.has(item.id)).length;

  // design/journeys 23: the last three level rewards reached and the next one.
  const reached = levelItems.filter((item) => economy.owned.has(item.id));
  const ahead = levelItems.filter((item) => !economy.owned.has(item.id));
  const window = [...reached.slice(-Math.max(3, 4 - ahead.length)), ...ahead.slice(0, Math.max(1, 4 - reached.length))].slice(0, 4);

  const note = (item: CatalogItem): Note => {
    const state = itemState(item, economy.owned, economy.look);
    if (state === "equipped") return { label: "Equipped", tone: "textSuccess" };
    if (state === "owned") return { label: "Owned", tone: "textSuccess" };
    if (state === "for_sale") return { label: `${grouped(item.price ?? 0)} coins`, tone: "textAccent" };
    const level = levelOf(item.id);
    const path = signaturePath(item.id);
    if (economy.progression && level) return { label: `Level ${level}`, tone: "textAccent" };
    if (economy.progression && path) return { label: `${PATH_NAMES[path]} day 20`, tone: "textAccent" };
    return { label: item.source === "level" || item.source === "mastery" ? "Locked" : "Achievement", tone: "textSecondary" };
  };
  const row = (item: CatalogItem, height: number) => (
    <ArtRow key={item.id} testID={`item-${item.id}`} art={itemIcon(item.id)} title={item.name} note={note(item)} height={height}
      onPress={() => router.push(`/item/${item.id}`)} />
  );

  const open = (next: "mastery" | "more") => router.push({ pathname: "/profile/collection", params: { view: next } });
  // Without progression there are no level or mastery groups: the first screen lists the whole catalog.
  const whole = view === "more" || !!economy.state && !economy.progression;
  const title = view === "mastery" ? "Mastery gear" : view === "more" ? "More equipment" : "Collection";
  const progress = economy.progression;

  return (
    <PushedScreen
      title={title}
      testID={view ? `collection-${view}-screen` : "collection-screen"}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/profile"))}
      accessory={
        // No frame lists the whole catalog before progression; it keeps its count (COSMETIC-03).
        economy.state && whole && !progress ? (
          <AppText variant="profileLevel" tone="textAccent" testID="collection-count">{`${have} / ${catalog.length}`}</AppText>
        ) : undefined
      }
    >
      {progress && !view ? (
        <Segmented label="Collection section" options={[{ value: "equipment", label: "Equipment" }, { value: "honors", label: "Honors" }]} value={section} onChange={setSection} />
      ) : null}
      {!economy.state ? (
        <OfflineNotice />
      ) : !view && section === "honors" && progress ? (
        <HonorsSection />
      ) : view === "mastery" ? (
        (() => {
          const gear = progress ? PATHS.map((path) => nextGear(path, progress.days[path])) : [];
          return (
            <>
              <LandscapeHero source={BACKDROP_STILLS.frost} height={175} fadeTop={66.5} fadeBottom={87.5} style={styles.gearScene}>
                {gear[0] ? <Image source={gear[0].art} resizeMode="contain" style={[styles.gearArt, pixelated]} accessibilityIgnoresInvertColors /> : null}
              </LandscapeHero>
              <View style={styles.gearRows}>
                {gear.map((entry) => (
                  <ArtRow key={entry.path} testID={`gear-${entry.path}`} art={entry.art} title={entry.name} height={93}
                    detail={[PATH_NAMES[entry.path], entry.target ? `${entry.days} / ${entry.target} days` : `${entry.days} days`]}
                    note={entry.target ? undefined : { label: "Owned", tone: "textSuccess" }}
                    onPress={() => router.push(`/goals/mastery/${entry.path}`)} />
                ))}
              </View>
              <View style={styles.gearLink}>
                <FlatRow testID="open-mastery-paths" ruled icon="award" title="View mastery" height={56}
                  onPress={() => router.push({ pathname: "/goals", params: { section: "mastery" } })} />
              </View>
            </>
          );
        })()
      ) : whole ? (
        <>
          <LandscapeHero source={BACKDROP_STILLS.sunward} height={164} fadeTop={62.3} fadeBottom={82} style={styles.moreScene}>
            <Image source={largeSprite(economy.look)} resizeMode="stretch" style={[styles.me, pixelated]}
              accessibilityRole="image" accessibilityLabel="Your equipped look" />
          </LandscapeHero>
          <View style={styles.moreRows}>{others.map((item) => row(item, 87))}</View>
          <View style={styles.moreShop}>
            <FlatRow testID="open-shop" ruled icon="shop" title="Shop" height={56} onPress={() => router.push("/profile/shop")} />
          </View>
        </>
      ) : (
        <>
          <View style={styles.levelHead}>
            <BlockHead title="Level rewards" />
          </View>
          <View testID="level-window" style={styles.window}>{window.map((item) => row(item, 65))}</View>
          <View style={styles.links}>
            <FlatRow testID="open-mastery-gear" ruled icon="award" title="Mastery gear" height={56} onPress={() => open("mastery")} />
            <FlatRow testID="open-more-equipment" ruled icon="backpack" title="More equipment" height={56} onPress={() => open("more")} />
            <FlatRow testID="open-level-rewards" ruled icon="map" title="All level rewards" height={56} onPress={() => router.push("/profile/level-rewards")} />
            <FlatRow testID="open-shop" ruled icon="shop" title="Shop" height={56} onPress={() => router.push("/profile/shop")} />
          </View>
        </>
      )}
    </PushedScreen>
  );
}

// design/journeys 23, P10, P11 (screen y): the switch at 113, "Level rewards" 178, rows 217 (65 tall), links 483;
// Mastery gear: frost landscape 104 to 279, the gear 15 into it, rows 302 (93 tall), View mastery 605; More
// equipment: sunward landscape 111 to 275, the explorer 19 into it, rows 284 (87 tall), Shop 10 under them.
const styles = StyleSheet.create({
  levelHead: { marginTop: 9 },
  window: { marginTop: -2 },
  links: { marginTop: -3 },
  gearScene: { marginTop: -7 },
  gearArt: { position: "absolute", top: 15, alignSelf: "center", width: 134, height: 134 },
  gearRows: { marginTop: 11 },
  gearLink: { marginTop: 14 },
  moreScene: { marginTop: 0 },
  me: { position: "absolute", top: 19, alignSelf: "center", width: 100.4, height: 124 },
  moreRows: { marginTop: -3 },
  moreShop: { marginTop: 0 },
});
