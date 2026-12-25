// Collection (design/places profile 21, 22): your chest with the level rewards around your level, then the ways into the
// rest. "More equipment" opens this screen again with that part. Ownership is the server's.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BARE_HEAD } from "../avatar/appearance";
import { itemCells } from "../avatar/itemCells";
import { PlaceRow, campGround } from "../places/Camp";
import { GearArt, GearRow, type Note } from "../places/Gear";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { HonorsSection } from "../progression/Honors";
import { shelfScene } from "../progression/ShelfScreen";
import { LEVEL_ITEMS, PATH_NAMES, signaturePath } from "../progression/rules";
import { useStackLink } from "../navigation/useStackLink";
import { AppText, Rule, Segmented, places } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, SLOTS, grouped, itemState } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem, CosmeticSlot } from "./types";

export type Filter = "all" | CosmeticSlot;
/** A server from before the separate pieces has no pants or shoes. */
export const filtersOf = (items: readonly CatalogItem[]): { value: Filter; label: string }[] => [
  { value: "all", label: "All" },
  ...SLOTS.filter((slot) => (slot !== "pants" && slot !== "shoes") || items.some((item) => item.slot === slot)).map((value) => ({ value, label: SLOT_LABELS[value] })),
];

/** The open chest with three of your things in it. */
const chest = (inside: readonly string[], cell = 4, spots = REWARD_SPOTS): PlaceArt => ({
  source: require("../../assets/places/profile/chest.png"), above: places.chestTop, width: 392, height: 328, anchor: 144, scrolls: true,
  children: () => <Inside ids={inside} cell={cell} spots={spots} />,
});
type Spots = readonly (readonly [number, number])[];
const REWARD_SPOTS: Spots = [[100, 200], [178, 212], [264, 218]];
/** Starter gear is drawn smaller, so a backpack stands inside the chest and not in front of it. */
const GEAR_SPOTS: Spots = [[114, 210], [196, 214], [278, 208]];
function Inside({ ids, cell, spots }: { ids: readonly string[]; cell: number; spots: Spots }) {
  const scale = useSceneScale();
  return ids.map((id, i) => {
    const size = itemCells(id) * cell * scale;
    return <GearArt key={id} id={id} cell={cell * scale} style={{ position: "absolute", left: spots[i][0] * scale - size / 2, top: spots[i][1] * scale - size / 2 }} />;
  });
}

export function CollectionScreen() {
  const router = useRouter();
  const link = useStackLink();
  const economy = useEconomy();
  const { view, section: opened } = useLocalSearchParams<{ view?: string; section?: string }>();
  // A path's honors (design/journeys 15) open the Honors section directly.
  const [section, setSection] = useState<"equipment" | "honors">(opened === "honors" ? "honors" : "equipment");
  // "No hat" is a choice in the wardrobe, not a thing to have.
  const catalog = (economy.state?.catalog ?? []).filter((item) => item.id !== BARE_HEAD);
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
    if (item.source === "set") return { label: "With its outfit", tone: "textSecondary" };
    return { label: item.source === "level" || item.source === "mastery" ? "Locked" : "Achievement", tone: "textSecondary" };
  };
  // What the Shop sells is tried on in the stall, with the tabs still there.
  const open = (item: CatalogItem) => () =>
    item.source === "shop" ? link("shop", { pathname: "/profile/shop", params: { item: item.id } }, true) : router.push(`/item/${item.id}`);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const progress = economy.progression;

  // Without progression there are no level or mastery groups: the first screen lists the whole catalog.
  if (view === "more" || (economy.state && !progress))
    return (
      <PlaceScreen testID={view ? `collection-${view}-screen` : "collection-screen"} place="camp" headerPlace="campHeader" ground={campGround}
        art={{ ...chest(others.filter((item) => economy.owned.has(item.id)).slice(0, 3).map((item) => item.id), 3, GEAR_SPOTS), anchor: 100 }}
        header={
          <PlaceNavHeader title={view === "more" ? "More equipment" : "Collection"} onBack={back} accessory={
            // No frame lists the whole catalog before progression; it keeps its count (COSMETIC-03).
            economy.state && !progress ? <AppText variant="profileLevel" tone="textAccent" testID="collection-count">{`${have} / ${catalog.length}`}</AppText> : undefined
          } />
        }>
        {(bottom) => (
          <UnderScene from={336} headerEnd={100} bottom={bottom}>
            {economy.state ? (
              <>
                <AppText variant="gearTitle" accessibilityRole="header">{progress ? "Starter and shop gear" : "Equipment"}</AppText>
                <View style={styles.window}>
                  {others.map((item, i) => (
                    <GearRow key={item.id} testID={`item-${item.id}`} art={<GearArt id={item.id} />} title={item.name} note={note(item)}
                      rule={i < others.length - 1} onPress={open(item)} />
                  ))}
                </View>
              </>
            ) : <OfflineNotice />}
          </UnderScene>
        )}
      </PlaceScreen>
    );

  const honors = section === "honors" && !!progress;
  const headerEnd = progress ? 144 : 100;
  return (
    <PlaceScreen testID="collection-screen" place="camp" headerPlace="campHeader" ground={campGround} contentKey={section}
      art={{ ...(honors ? shelfScene(economy.shelf) : chest(reached.slice(-3).map((item) => item.id))), anchor: headerEnd }}
      header={
        <PlaceNavHeader title="Collection" onBack={back} tight>
          {progress ? (
            <Segmented label="Collection section" options={[{ value: "equipment", label: "Equipment" }, { value: "honors", label: "Honors" }]} value={section} onChange={setSection} />
          ) : null}
        </PlaceNavHeader>
      }>
      {(bottom) => honors ? <HonorsSection bottom={bottom} /> : (
        <UnderScene from={336} headerEnd={headerEnd} bottom={bottom}>
          {!economy.state ? <OfflineNotice /> : (
            <>
              <AppText variant="gearTitle" accessibilityRole="header">Level rewards</AppText>
              <View testID="level-window" style={styles.window}>
                {window.map((item, i) => (
                  <GearRow key={item.id} testID={`item-${item.id}`} art={<GearArt id={item.id} />} title={item.name} note={note(item)}
                    rule={i < window.length - 1} onPress={open(item)} />
                ))}
              </View>
              <Rule style={styles.links} />
              {/* The gear of a path is on its own page in Goals. */}
              <PlaceRow testID="open-mastery-gear" icon="award" title="Mastery gear" height={51} onPress={() => router.navigate({ pathname: "/goals", params: { section: "mastery" } })} />
              <PlaceRow testID="open-more-equipment" icon="backpack" title="More equipment" height={51}
                onPress={() => router.push({ pathname: "/profile/collection", params: { view: "more" } })} />
              <PlaceRow testID="open-level-rewards" icon="map" title="All level rewards" height={51} rule={false} onPress={() => router.push("/profile/level-rewards")} />
            </>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

// design/places profile 21: "Level rewards" at 336, rows of 53 from 368, the rule 580, the ways on from 586 every 51.
// More equipment keeps the chest, with your first three pieces in it: its heading at 336 and every row from 368.

const styles = StyleSheet.create({
  window: { marginTop: 7 },
  links: { marginBottom: 5 },
});
