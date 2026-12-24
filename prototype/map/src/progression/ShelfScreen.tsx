// Your shelf (design/places profile 29, 30, 32, 33): four spots, and everything the player has earned to put in them.
// Tap a spot, then what goes in it. Nothing changes for anyone until the server has saved it.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { at, campGround } from "../places/Camp";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { ShelfThings, ShelfTileArt } from "../places/ShelfArt";
import { AppText, Button, Capsule, Icon, Tap, color, haptics, placeThemes, places } from "../ui";
import { SHELF_SPOTS, putOnShelf, sameShelf, shelfThing, type Shelf } from "./shelf";
import { ProgressUnavailable } from "./states";

/** The middle of each spot on the honors shelf. Its board is at 272, where a thing stands. */
export const HONOR_SPOTS = [59, 151, 243, 335] as const;
const BOARD = 272;

/** The honors shelf with what stands on it, and the spot being filled. */
export const shelfScene = (shelf: Shelf, spot?: number): PlaceArt => ({
  source: require("../../assets/places/profile/honors-shelf.png"), above: places.shelfTop, width: 392, height: 328, anchor: 144, scrolls: true,
  children: () => <Things shelf={shelf} spot={spot} />,
});
function Things({ shelf, spot }: { shelf: Shelf; spot?: number }) {
  const scale = useSceneScale();
  return (
    <>
      {spot === undefined ? null : <View style={[at(scale, HONOR_SPOTS[spot] - 42, BOARD - 74, 84, 78), styles.chosen]} />}
      <ShelfThings shelf={shelf} places={HONOR_SPOTS.map((middle) => [middle, BOARD] as const)} scale={scale} />
    </>
  );
}

const nameOf = (key: string | null) => {
  const thing = shelfThing(key);
  return thing ? `${thing.name}, ${thing.detail}` : "empty";
};

export function ShelfScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const scale = useSceneScale();
  const saved = economy.shelf;
  /** An unsaved arrangement only, so a refreshed shelf is never overwritten by an old one. */
  const [draft, setDraft] = useState<Shelf | null>(null);
  const [spot, setSpot] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [justSaved]);

  const shelf = draft ?? saved;
  const changed = !sameShelf(shelf, saved);
  const earned = economy.shelfEarned?.filter((key) => shelfThing(key)) ?? null;
  const held = shelfThing(shelf[spot]);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  const choose = (key: string | null) => {
    haptics.selection();
    setFailed(false);
    setJustSaved(false);
    setDraft(putOnShelf(shelf, spot, key));
  };
  const save = async () => {
    setSaving(true);
    setFailed(false);
    const result = await economy.saveShelf(shelf);
    setSaving(false);
    if (result?.status !== "ok") {
      haptics.failure();
      setFailed(true);
      return;
    }
    haptics.confirmed();
    setDraft(null);
    setJustSaved(true);
  };

  const tiles: (string | null)[] = [null, ...(earned ?? [])];
  const rows = Array.from({ length: Math.ceil(tiles.length / 4) }, (_, i) => tiles.slice(i * 4, i * 4 + 4));
  return (
    <PlaceScreen testID="shelf-screen" place="camp" headerPlace="camp" ground={campGround} art={shelfScene(shelf, earned ? spot : undefined)}
      header={<PlaceNavHeader title="Your shelf" onBack={back} />}>
      {(bottom) => !earned ? (
        <UnderScene from={300} headerEnd={100} bottom={bottom}><ProgressUnavailable what="your shelf" /></UnderScene>
      ) : (
        // The scene is 44 pt higher than on Honors, where the section switch stands over it.
        <UnderScene from={292} headerEnd={100} bottom={bottom}>
          {Array.from({ length: SHELF_SPOTS }, (_, i) => (
            <Tap key={i} testID={`spot-${i}`} press="control" accessibilityRole="button" accessibilityState={{ selected: i === spot }} aria-selected={i === spot}
              accessibilityLabel={`Spot ${i + 1} of ${SHELF_SPOTS}, ${nameOf(shelf[i])}`}
              onPress={() => {
                haptics.selection();
                setSpot(i);
              }}
              style={at(scale, HONOR_SPOTS[i] - 46, 54, 92, 92)} />
          ))}
          {justSaved ? <Capsule tone="success" label="Saved" icon="check" testID="shelf-saved" style={styles.chip} /> : null}
          <View accessible accessibilityLiveRegion="polite" testID="shelf-in-spot">
            <AppText variant="shelfName" tone="textAccent" align="center">{held?.name ?? "Empty spot"}</AppText>
            <AppText variant="stripLine" tone="textSecondary" align="center">
              {held?.detail ?? (earned.length ? "Pick something you’ve earned" : "Finish an adventure to earn something for your shelf")}
            </AppText>
          </View>
          {earned.length ? (
            <View style={styles.tiles}>
              {rows.map((row, r) => (
                <View key={r} style={styles.row}>
                  {row.map((key) => {
                    const thing = shelfThing(key);
                    const here = key === shelf[spot];
                    const placed = key !== null && shelf.includes(key);
                    return (
                      <Tap key={key ?? "none"} testID={key ? `shelf-${key}` : "shelf-none"} press="control" accessibilityRole="button"
                        accessibilityState={{ selected: here }} aria-selected={here}
                        accessibilityLabel={key ? `${nameOf(key)}${placed ? ", on your shelf" : ""}` : "Leave this spot empty"}
                        onPress={() => choose(key)} style={[styles.tile, (here || placed) && styles.placed, here && styles.here]}>
                        {thing ? <ShelfTileArt thing={thing} /> : <Icon name="close" size={22} color={placeThemes.camp.textSecondary} />}
                        {placed ? <View style={styles.tick}><Icon name="check" size={11} color={color.textOnGold} /></View> : null}
                      </Tap>
                    );
                  })}
                  {Array.from({ length: 4 - row.length }, (_, i) => <View key={`gap-${i}`} style={styles.gap} />)}
                </View>
              ))}
            </View>
          ) : null}
          {earned.length ? (
            <View style={styles.foot}>
              {failed ? (
                <View style={styles.line}>
                  <Icon name="warning" size={16} color={color.danger} />
                  <AppText variant="headNote" tone="textDanger" accessibilityRole="alert" style={styles.words}>Couldn’t save your shelf. Try again.</AppText>
                </View>
              ) : (
                <View style={styles.line}>
                  <Icon name="show" size={16} color={placeThemes.camp.textSecondary} />
                  <AppText variant="stripLine" tone="textSecondary" style={styles.words}>Everyone can see your shelf.</AppText>
                </View>
              )}
              <View style={styles.actions}>
                <Button label={saving ? "Saving shelf…" : "Save shelf"} icon="check" testID="shelf-save" disabled={!changed || saving} onPress={() => void save()} style={[styles.action, styles.grow]} />
                <Button variant="secondary" label="Reset" testID="shelf-reset" disabled={!changed || saving} style={[styles.action, styles.quiet, styles.reset]}
                  onPress={() => {
                    setDraft(null);
                    setFailed(false);
                  }} />
              </View>
            </View>
          ) : null}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

// 29: the name at 292, the tiles from 358 (64 high, 8 apart), the line at 650, Save 244 and Reset 96 at 684.
const styles = StyleSheet.create({
  chosen: { borderRadius: 12, borderWidth: 2, borderColor: color.accent, backgroundColor: "rgba(249, 250, 255, 0.12)" },
  chip: { position: "absolute", left: 20, top: 8 },
  tiles: { marginTop: 16, gap: 8 },
  row: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, height: 64, borderRadius: 14, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 2, borderColor: "transparent", backgroundColor: placeThemes.camp.surface },
  gap: { flex: 1, borderWidth: 2, borderColor: "transparent" },
  placed: { backgroundColor: placeThemes.camp.button },
  here: { borderColor: color.accent },
  tick: { position: "absolute", right: 3, top: 3, width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: color.accent },
  foot: { marginTop: "auto", paddingTop: 8, gap: 10 },
  line: { flexDirection: "row", gap: 8, minHeight: 24, alignItems: "center", justifyContent: "center" },
  words: { flexShrink: 1 },
  actions: { flexDirection: "row", gap: 10 },
  action: { minHeight: 50 },
  quiet: { backgroundColor: placeThemes.camp.surface },
  reset: { width: 96, paddingHorizontal: 8 },
  grow: { flex: 1 },
});
