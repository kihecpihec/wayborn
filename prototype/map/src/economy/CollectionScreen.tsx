// Collection (design/places/wardrobe): what the player earned. Their achievements stand in the cabinet, where every spot opens
// and a shadow says how far along they are, and Honors are their title, frame and shelf (design/places profile 34). Clothes are
// all in Customize. Ownership and progress are the server's.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BARE_HEAD } from "../avatar/appearance";
import { cellFor, itemCells } from "../avatar/itemCells";
import { at, campGround } from "../places/Camp";
import { GearArt, GearRow, PixelArt, type Note } from "../places/Gear";
import { PaperNote } from "../places/PaperNote";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale, type PlaceArt, type PlaceBottom } from "../places/PlaceScreen";
import { TROPHY_ART } from "../places/ShelfArt";
import { HonorsSection } from "../progression/Honors";
import { shelfScene } from "../progression/ShelfScreen";
import type { AchievementId } from "../progression/shelf";
import { useStackLink } from "../navigation/useStackLink";
import { AppText, BlockHead, MapImage, MapSymbol, ProgressTrack, Segmented, Tap, color, haptics, placeThemes, places } from "../ui";
import { TROPHIES, cabinet, trophySpot } from "./Cabinet";
import { useEconomy } from "./EconomyProvider";
import { LanternArt, StatisticsLantern } from "./Fireflies";
import { goalIcon } from "./goalIcons";
import { FIREFLY_KEEPER, achievementLine, grouped, itemState } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { coins } from "./stall";
import type { Achievement, CatalogItem } from "./types";
import { and, doneOf, pieceName, untilDone } from "./wardrobe";
import { Piece } from "./WardrobeTiles";

export function CollectionScreen() {
  const router = useRouter();
  const link = useStackLink();
  const economy = useEconomy();
  const insets = useSafeAreaInsets();
  const scale = useSceneScale();
  const params = useLocalSearchParams<{ section?: string; achievement?: string; at?: string }>();
  // A path's honors (design/journeys 15) open the Honors section directly, and Customize one achievement.
  const [section, setSection] = useState<"achievements" | "honors">(params.section === "honors" ? "honors" : "achievements");
  const [chosen, setChosen] = useState<string | null>(params.achievement ?? null);
  const request = `${params.section}:${params.achievement}:${params.at}`;
  const [asked, setAsked] = useState(request);
  if (asked !== request) {
    setAsked(request);
    setSection(params.section === "honors" ? "honors" : "achievements");
    setChosen(params.achievement ?? null);
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  // Without progression the released Collection stays: the whole catalog and how much of it is the player's (COSMETIC-03).
  if (economy.state && !economy.progression) return <Everything onBack={back} />;

  const honors = section === "honors" && !!economy.progression;
  const all = economy.achievements?.achievements ?? [];
  const open = honors ? undefined : all.find((a) => a.id === chosen);
  const keeper = honors ? undefined : all.find((a) => a.id === FIREFLY_KEEPER);
  const choose = (id: string) => {
    haptics.selection();
    setChosen((now) => (now === id ? null : id));
  };
  const item = open?.unlockItem ? economy.state?.catalog.find((entry) => entry.id === open.unlockItem) : undefined;
  const headerEnd = economy.progression ? 144 : 100;
  return (
    <PlaceScreen testID="collection-screen" place="camp" headerPlace="campHeader" ground={campGround} contentKey={section}
      art={{ ...(honors ? shelfScene(economy.shelf) : cabinet), anchor: headerEnd }}
      footer={open ? <Opened achievement={open} item={item} onWear={item && (() => link("customize", { pathname: "/profile/customize", params: { item: item.id, at: String(Date.now()) } }, true))} /> : null}
      header={
        <View>
          {keeper ? (
            // It hangs from the top of the screen, behind the title and the switch, and opens as the others do.
            <View style={[styles.hanging, { top: -insets.top }]} pointerEvents="none"><StatisticsLantern caught={keeper.progress} inset={insets.top} /></View>
          ) : null}
          <PlaceNavHeader title="Collection" onBack={back} tight accessory={keeper ? (
            <Tap testID={`spot-${FIREFLY_KEEPER}`} press="control" accessibilityRole="button" accessibilityLabel={spoken(keeper)} accessibilityState={{ selected: open === keeper }} aria-selected={open === keeper}
              onPress={() => choose(FIREFLY_KEEPER)} style={{ width: 74 * scale, height: 44, marginRight: 8 * scale - 7 }} />
          ) : undefined}>
            {economy.progression ? (
              <Segmented label="Collection section" options={[{ value: "achievements", label: "Achievements" }, { value: "honors", label: "Honors" }]} value={section} onChange={setSection} />
            ) : null}
          </PlaceNavHeader>
        </View>
      }>
      {(bottom) => honors ? <HonorsSection bottom={bottom} /> : <Cabinet bottom={bottom} headerEnd={headerEnd} all={all} known={!!economy.achievements} catalog={economy.state?.catalog ?? []} chosen={open?.id ?? null} onChoose={choose} />}
    </PlaceScreen>
  );
}

const isDone = (a: Achievement) => a.unlockedAt !== null;
const far = (a: Achievement) => (a.target > 0 ? Math.min(1, a.progress / a.target) : 0);
const spoken = (a: Achievement) => `${a.title}, ${isDone(a) ? "unlocked" : doneOf(a)}`;

function Cabinet({ bottom, headerEnd, all, known, catalog, chosen, onChoose }: {
  bottom: PlaceBottom; headerEnd: number; all: readonly Achievement[]; known: boolean; catalog: readonly CatalogItem[]; chosen: string | null; onChoose: (id: string) => void;
}) {
  const scale = useSceneScale();
  if (!known) return <UnderScene from={458} headerEnd={headerEnd} bottom={bottom}><OfflineNotice what="your achievements" /></UnderScene>;
  const done = all.filter(isDone).length;
  // The nearest first.
  const open = all.filter((a) => !isDone(a)).sort((a, b) => far(b) - far(a));
  return (
    <>
      <UnderScene from={458} headerEnd={headerEnd} bottom={bottom}>
        <View testID="achievements">
          <BlockHead large title={open.length ? "In progress" : "Everything unlocked"} note={`${done} of ${all.length} unlocked`} noteTone="textSuccess" />
          {open.map((a) => {
            const item = a.unlockItem ? catalog.find((entry) => entry.id === a.unlockItem) : undefined;
            const parts = [achievementLine(a), item && pieceName(item)].filter((part): part is string => !!part);
            return (
              <Tap key={a.id} testID={`achievement-${a.id}`} accessibilityRole="button" accessibilityState={{ selected: a.id === chosen }} aria-selected={a.id === chosen}
                accessibilityLabel={[a.title, untilDone(a), ...parts, a.coins > 0 ? coins(a.coins) : null].filter(Boolean).join(", ")} onPress={() => onChoose(a.id)} style={styles.going}>
                <View style={styles.prize}>
                  {a.id === FIREFLY_KEEPER ? <LanternArt caught={a.progress} /> : a.unlockItem ? <GearArt id={a.unlockItem} cell={cellFor(a.unlockItem, 3, PRIZE)} /> : <PixelArt source={goalIcon(a.icon)} size={36} />}
                </View>
                <View style={styles.grow}>
                  <View style={styles.goingTitle}>
                    <AppText variant="noteTitle" style={styles.grow}>{a.title}</AppText>
                    {a.coins > 0 ? <AppText variant="noteValue" tone="textAccent">{`+${grouped(a.coins)} coins`}</AppText> : null}
                  </View>
                  <AppText variant="stripLine" tone="textSecondary" style={styles.goingDetail}>{parts.join("  ·  ")}</AppText>
                  <ProgressTrack height={7} value={Math.min(a.progress, a.target)} max={a.target} label={`${a.title}: ${achievementLine(a)}`} />
                </View>
              </Tap>
            );
          })}
        </View>
      </UnderScene>
      {TROPHIES.map(([id], i) => {
        const a = all.find((entry) => entry.id === id);
        if (!a) return null;
        const [left, top, width, height] = trophySpot(i);
        return (
          <Tap key={id} testID={`spot-${id}`} press="control" accessibilityRole="button" accessibilityLabel={spoken(a)} accessibilityState={{ selected: id === chosen }} aria-selected={id === chosen}
            onPress={() => onChoose(id)} style={at(scale, left, top - headerEnd, width, height + 10)}>
            {id === chosen ? <View style={[styles.ring, { bottom: 10 * scale - 3 }, isDone(a) ? null : styles.ringShadow]} /> : null}
            {isDone(a) ? null : (
              // How far along it is, on the board under its shadow.
              <View style={[at(scale, 16, 71, 48, 6), styles.board]}><View style={[styles.boardDone, { width: `${Math.round(far(a) * 100)}%` }]} /></View>
            )}
          </Tap>
        );
      })}
    </>
  );
}

/** One achievement on paper: what to do, how far they are and what they get. */
function Opened({ achievement: a, item, onWear }: { achievement: Achievement; item?: CatalogItem; onWear?: () => void }) {
  const { look } = useEconomy();
  const gets = and([...(item ? [`the ${pieceName(item)}`] : []), ...(a.coins > 0 ? [coins(a.coins)] : [])]);
  const line = [
    isDone(a) ? `${untilDone(a)}. Done!` : `${untilDone(a)}: ${doneOf(a)}.`,
    gets ? `${isDone(a) ? "You got" : "You get"} ${gets}.` : null,
  ].filter(Boolean).join("\n");
  return (
    <PaperNote testID="opened-achievement" ground={campGround} title={a.title} line={line} done={isDone(a) ? null : far(a)}
      picture={item ? <Piece item={item} look={look} room={60} /> : <Trophy id={a.id} icon={a.icon} />}>
      {onWear ? <MapSymbol testID="wear-achievement" symbol="rail" label={isDone(a) ? "See it on you" : "Try it on"} onPress={onWear} style={styles.rail} /> : null}
    </PaperNote>
  );
}
const Trophy = ({ id, icon }: { id: string; icon: string }) => Object.hasOwn(TROPHY_ART, id)
  ? <MapImage source={TROPHY_ART[id as AchievementId].source} width={66} height={56} /> : <PixelArt source={goalIcon(icon)} size={48} />;

/** The open chest with three of your things in it, for a server without achievements' cabinet and honors. */
const chest = (inside: readonly string[]): PlaceArt => ({
  source: require("../../assets/places/profile/chest.png"), above: places.chestTop, width: 392, height: 328, anchor: 100, scrolls: true,
  children: () => <Inside ids={inside} />,
});
/** Starter gear is drawn at 3 pt a pixel, so a backpack stands inside the chest and not in front of it. */
const GEAR_SPOTS = [[114, 210], [196, 214], [278, 208]] as const;
function Inside({ ids }: { ids: readonly string[] }) {
  const scale = useSceneScale();
  return ids.map((id, i) => {
    const size = itemCells(id) * 3 * scale;
    return <GearArt key={id} id={id} cell={3 * scale} style={{ position: "absolute", left: GEAR_SPOTS[i][0] * scale - size / 2, top: GEAR_SPOTS[i][1] * scale - size / 2 }} />;
  });
}

function Everything({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const link = useStackLink();
  const economy = useEconomy();
  // "No hat" is a choice in the wardrobe, not a thing to have.
  const catalog = (economy.state?.catalog ?? []).filter((item) => item.id !== BARE_HEAD);
  // design/journeys P11: what you own first, then what the shop sells by price, then the rest.
  const order = (item: CatalogItem) => (economy.owned.has(item.id) ? 0 : item.price !== null ? 1 : 2);
  const items = [...catalog].sort((a, b) => order(a) - order(b) || (order(a) === 1 ? (a.price ?? 0) - (b.price ?? 0) : 0));
  const mine = items.filter((item) => economy.owned.has(item.id));
  const note = (item: CatalogItem): Note => {
    const state = itemState(item, economy.owned, economy.look);
    if (state === "equipped") return { label: "Equipped", tone: "textSuccess" };
    if (state === "owned") return { label: "Owned", tone: "textSuccess" };
    if (state === "for_sale") return { label: coins(item.price ?? 0), tone: "textAccent" };
    if (item.source === "set") return { label: "With its outfit", tone: "textSecondary" };
    return { label: item.source === "level" || item.source === "mastery" ? "Locked" : "Achievement", tone: "textSecondary" };
  };
  return (
    <PlaceScreen testID="collection-screen" place="camp" headerPlace="campHeader" ground={campGround} art={chest(mine.slice(0, 3).map((item) => item.id))}
      header={<PlaceNavHeader title="Collection" onBack={onBack} accessory={<AppText variant="profileLevel" tone="textAccent" testID="collection-count">{`${mine.length} / ${catalog.length}`}</AppText>} />}>
      {(bottom) => (
        <UnderScene from={336} headerEnd={100} bottom={bottom}>
          <AppText variant="gearTitle" accessibilityRole="header">Equipment</AppText>
          <View style={styles.window}>
            {items.map((item, i) => (
              <GearRow key={item.id} testID={`item-${item.id}`} art={<GearArt id={item.id} />} title={item.name} note={note(item)} rule={i < items.length - 1}
                // What the Shop sells is tried on in the stall, with the tabs still there.
                onPress={() => (item.source === "shop" ? link("shop", { pathname: "/profile/shop", params: { item: item.id } }, true) : router.push(`/item/${item.id}`))} />
            ))}
          </View>
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const PRIZE = 46;
// design/places/wardrobe, frame y: the cabinet to 448, its spots from 168 every 84, the list from 458 with rows of 72.
const styles = StyleSheet.create({
  grow: { flex: 1 },
  hanging: { position: "absolute", left: 0, right: 0, bottom: 0 },
  going: { marginTop: 6, minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12 },
  prize: { width: PRIZE, height: PRIZE, alignItems: "center", justifyContent: "center" },
  goingTitle: { flexDirection: "row", gap: 12 },
  goingDetail: { marginTop: 1, marginBottom: 8 },
  ring: { position: "absolute", left: -3, right: -3, top: -3, borderRadius: 12, borderWidth: 3, borderColor: color.accent, pointerEvents: "none" },
  ringShadow: { backgroundColor: `${placeThemes.camp.button}88` },
  board: { borderWidth: 1, borderColor: places.boxes.outline, backgroundColor: places.wardrobe.track },
  boardDone: { height: "100%", backgroundColor: color.accent },
  rail: { marginVertical: -6 },
  window: { marginTop: 7 },
});
