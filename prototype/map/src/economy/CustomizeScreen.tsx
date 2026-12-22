// COS-01 / COS-01b / COS-05..07 Customize: Appearance (body, hair, face; free), Equipment (items you own) and
// Backdrops (design/journeys 21, P02, P03, 25, 22, 72). A choice only previews; Profile and the Map change after the server
// saves. One Save and one Reset cover all three.
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon } from "../avatar/sprites";
import { BARE_HEAD, type Look } from "../avatar/appearance";
import {
  CHARACTER_OPTIONS,
  OPTION_NAMES,
  sameCharacter,
  swatch,
  type Avatar,
  type Character,
} from "../avatar/character";
import { portraitUri } from "../avatar/spriteUris";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Capsule, FlatRow, Icon, InfoNotice, OptionTile, Segmented, Swatch, TextAction, Appear, Pop, Tap, color, haptics } from "../ui";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BackdropSection, ownsBackdrop } from "./BackdropSection";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { BACKDROPS, type BackdropId } from "../progression/rules";
import { knownPet, type PetId } from "../pets/art";
import { PetImage } from "../pets/PetArt";
import { useEconomy } from "./EconomyProvider";
import { SLOTS, SLOT_LABELS, sameAvatar, sameLook } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CosmeticSlot } from "./types";

type Section = "appearance" | "equipment" | "backdrops";
type Part = "body" | "hair" | "face";
const rgb = ([r, g, b]: readonly number[]) => `rgb(${r}, ${g}, ${b})`;

export function CustomizeScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const saved = economy.look;
  const catalog = economy.state?.catalog ?? [];
  /** Unsaved choices only, so a refreshed saved look is never overwritten by an old preview. */
  const [changes, setChanges] = useState<Partial<Avatar>>({});
  const params = useLocalSearchParams<{ section?: string; backdrop?: string }>();
  const [section, setSection] = useState<Section>(params.section === "backdrops" ? "backdrops" : params.section === "pet" ? "equipment" : "appearance");
  /** The previewed backdrop; null shows the saved one. A reward link may open on the scene it granted. */
  const [scene, setScene] = useState<BackdropId | null>(() => BACKDROPS.find((id) => id === params.backdrop) ?? null);
  const [part, setPart] = useState<Part>("body");
  const [slot, setSlot] = useState<CosmeticSlot | "pet">(params.section === "pet" ? "pet" : "head");
  /** The previewed pet; undefined shows the saved one, null is "No pet". */
  const [petChoice, setPetChoice] = useState<PetId | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Brief confirmation after a save; the saved state itself shows no badge. */
  const [justSaved, setJustSaved] = useState(false);
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [justSaved]);
  const preview: Avatar = { ...saved, ...changes };
  const savedScene = knownBackdrop(economy.backdrop);
  const shownScene = scene ?? savedScene;
  const sceneOwned = ownsBackdrop(economy.progression, shownScene);
  /** A locked scene is only ever a preview, so it is never part of a save. */
  const sceneChanged = shownScene !== savedScene && sceneOwned;
  const unicorn = economy.pets?.pets.find((entry) => entry.id === "unicorn") ?? null;
  const shownPet = petChoice === undefined ? economy.pet : petChoice;
  const petChanged = shownPet !== economy.pet;
  const lookChanged = !sameAvatar(preview, saved) || sceneChanged;
  const changed = lookChanged || petChanged;
  const lockedScene = section === "backdrops" && !!economy.progression && !sceneOwned;
  const itemsChanged = !sameLook(preview, saved);
  const characterChanged = !sameCharacter(preview, saved);
  const gear: CosmeticSlot = slot === "pet" ? "head" : slot;
  const owned = catalog.filter((item) => item.slot === gear && economy.owned.has(item.id));

  const choose = <K extends keyof Avatar>(key: K, value: Avatar[K]) => {
    setError(null);
    setJustSaved(false);
    setChanges((current) => ({ ...current, [key]: value }));
  };

  const reset = () => {
    setChanges({});
    setScene(null);
    setPetChoice(undefined);
    setError(null);
  };
  const choosePet = (pet: PetId | null) => {
    haptics.selection();
    setError(null);
    setJustSaved(false);
    setPetChoice(pet);
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    const { head, outfit, pack, base, skin, hair, hairColour, eyes, facialHair, detail } = preview;
    const result = !lookChanged ? { status: "ok" as const } : sceneChanged
      ? await economy.saveAppearance({ head, outfit, pack, base, skin, hair, hairColour, eyes, facialHair, detail, backdrop: shownScene })
      : await economy.equip(preview);
    // The pet is its own save. If only that fails, the look above is already saved and the pet stays a preview.
    const petResult = result?.status === "ok" && petChanged ? await economy.savePet(shownPet) : null;
    setSaving(false);
    if (result?.status === "ok") {
      setChanges({});
      setScene(null);
      if (petChanged && petResult?.status !== "ok") {
        haptics.failure();
        setError(petResult?.status === "conflict" ? PET_CONFLICT : PET_OFFLINE);
        return;
      }
      haptics.confirmed();
      setPetChoice(undefined);
      setJustSaved(true);
      return;
    }
    haptics.failure();
    setError(
      result
        ? result.status === "invalid_character"
          ? "That appearance isn't available."
          : "That item isn't in your collection."
        : SAVE_OFFLINE,
    );
  };

  /** A portrait with one option applied, drawn with the rest of the preview and a bare head. */
  const tile = (key: keyof Character, id: string, size: 3 | 5 = 3) => portraitUri({ ...preview, [key]: id, head: BARE_HEAD }, size);

  // design/journeys P02, P03: one row of 79 pt tiles, 10 apart; more options scroll sideways.
  const tiles = (key: keyof Character, ids: readonly string[], testPrefix: string) => (
    <Appear key={key}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.tiles}>
        {ids.map((id) => (
          <OptionTile
            key={id}
            testID={`${testPrefix}-${id}`}
            source={{ uri: tile(key, id) }}
            label={(OPTION_NAMES[key] as Record<string, string>)[id]}
            selected={preview[key] === id}
            onPress={() => choose(key, id as never)}
          />
        ))}
      </ScrollView>
    </Appear>
  );
  // design/journeys 21, P02: 34 pt swatches every 57 pt; more colours scroll sideways.
  const swatches = (key: "skin" | "hairColour" | "eyes", ids: readonly string[], testPrefix: string) => (
    <Appear key={key}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.row, styles.swatchRow]}>
        {ids.map((id) => (
          <Swatch
            key={id}
            testID={`${testPrefix}-${id}`}
            colour={rgb(swatch(key, id))}
            label={(OPTION_NAMES[key] as Record<string, string>)[id]}
            selected={preview[key] === id}
            onPress={() => choose(key, id as never)}
          />
        ))}
      </ScrollView>
    </Appear>
  );
  /** After a switch the head sits 30 below it (21), after tiles or a switch row 13 (P02, P03). */
  const heading = (title: string, afterTiles = false) => (
    <AppText variant="rowTitle" accessibilityRole="header" style={[styles.heading, afterTiles && styles.headingAfterTiles]}>{title}</AppText>
  );
  /** Changing tabs or leaving drops a locked preview: it can never be saved. */
  const dropLocked = () => {
    if (!sceneOwned) setScene(null);
  };

  // design/journeys E05: a failed save keeps the preview on the scene and offers to retry or discard it.
  if (error && !lockedScene)
    return (
      <PushedScreen title="Appearance not saved" testID="customize-screen" onBack={() => setError(null)}>
        <SceneShowcase bleed look={preview} pet={shownPet} backdrop={shownScene} containerStyle={styles.failedScene} />
        <View style={styles.failedNotice}>
          <InfoNotice
            alert
            icon="cloudOff"
            iconColor={color.textSecondary}
            minHeight={82}
            text={error === PET_OFFLINE || error === PET_CONFLICT ? error : error === SAVE_OFFLINE ? "Your saved look hasn’t changed. Reconnect and try again." : `${error} Your saved look hasn’t changed.`}
          />
        </View>
        <View style={styles.failedActions}>
          <Button label="Try again" onPress={() => void save()} loading={saving} />
          <Button variant="secondary" label="Discard preview" onPress={reset} />
        </View>
      </PushedScreen>
    );
  return (
    <PushedScreen
      title="Customize"
      testID="customize-screen"
      onBack={() => (lockedScene ? setScene(null) : router.back())}
    >
      {economy.state ? (
        <View style={styles.sections}>
          <Segmented
            label="Customize section"
            value={section}
            onChange={(value) => {
              dropLocked();
              setSection(value);
            }}
            options={[
              // A dot marks a section with an unsaved choice.
              { value: "appearance", label: "Appearance", marked: characterChanged },
              { value: "equipment", label: "Equipment", marked: itemsChanged || petChanged },
              ...(economy.progression ? [{ value: "backdrops" as const, label: "Backdrops" }] : []),
            ]}
          />
        </View>
      ) : null}
      <SceneShowcase look={preview} pet={shownPet} backdrop={shownScene} containerStyle={styles.scene}>
        {justSaved ? <Capsule tone="success" label="Saved" icon="check" testID="stage-chip" style={styles.chip} /> : null}
      </SceneShowcase>
      {!economy.state ? (
        <OfflineNotice />
      ) : (
        <>
          {section === "backdrops" && economy.progression ? (
            <BackdropSection
              progression={economy.progression}
              saved={savedScene}
              shown={shownScene}
              onShow={(id) => {
                setError(null);
                setJustSaved(false);
                setScene(id);
              }}
            />
          ) : section === "appearance" ? (
            <>
              <View style={styles.parts}>
                <Segmented
                  label="Appearance part"
                  value={part}
                  onChange={setPart}
                  options={[
                    { value: "body", label: "Body" },
                    { value: "hair", label: "Hair" },
                    { value: "face", label: "Face" },
                  ]}
                />
              </View>
              {part === "body" ? (
                <>
                  <View style={styles.base}>
                    <Segmented label="Body" value={preview.base} onChange={(id) => choose("base", id)}
                      options={CHARACTER_OPTIONS.base.map((id) => ({ value: id, label: OPTION_NAMES.base[id], testID: `base-${id}` }))} />
                  </View>
                  {heading("Skin tone")}
                  {swatches("skin", CHARACTER_OPTIONS.skin, "skin")}
                </>
              ) : part === "hair" ? (
                <>
                  {tiles("hair", CHARACTER_OPTIONS.hair, "hair")}
                  {heading("Hair color", true)}
                  {swatches("hairColour", CHARACTER_OPTIONS.hairColour, "haircolour")}
                </>
              ) : (
                <>
                  {tiles("detail", FACE_DETAILS, "detail")}
                  {heading("Facial hair", true)}
                  <View style={styles.facial}>
                    <Segmented label="Facial hair" value={preview.facialHair} onChange={(id) => choose("facialHair", id)}
                      options={CHARACTER_OPTIONS.facialHair.map((id) => ({ value: id, label: OPTION_NAMES.facialHair[id], testID: `facial-${id}` }))} />
                  </View>
                  {heading("Eyes")}
                  {swatches("eyes", CHARACTER_OPTIONS.eyes, "eyes")}
                </>
              )}
            </>
          ) : (
            <>
              <View style={styles.slots}>
                <Segmented
                  label="Item type"
                  value={slot}
                  onChange={setSlot}
                  options={[
                    ...SLOTS.map((value) => ({ value, label: SLOT_LABELS[value], marked: preview[value] !== saved[value] })),
                    ...(unicorn ? [{ value: "pet" as const, label: "Pet", marked: petChanged }] : []),
                  ]}
                />
              </View>
              {slot === "pet" && unicorn ? (
                // design/pets 02: "No pet" and the unicorn on the equipment cards, then what it does.
                <>
                  <Appear style={[styles.itemRow, styles.petRow]}>
                    <Tap
                      press="control"
                      testID="pet-none"
                      accessibilityRole="button"
                      accessibilityLabel={`No pet${economy.pet === null ? ", Equipped" : shownPet === null ? ", Preview" : ""}`}
                      accessibilityState={{ selected: shownPet === null }}
                      aria-selected={shownPet === null}
                      onPress={() => choosePet(null)}
                      style={styles.item}
                    >
                      <View style={[styles.card, styles.petCard, shownPet === null && styles.cardChosen]}>
                        <Icon name="block" size={26} color={color.textSecondary} />
                      </View>
                      <AppText variant="captionStrong" align="center" tone={shownPet === null ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.itemName} chrome>No pet</AppText>
                    </Tap>
                    <Tap
                      press="control"
                      testID="pet-unicorn"
                      accessibilityRole="button"
                      accessibilityLabel={unicorn.owned
                        ? `Unicorn, ${economy.pet === "unicorn" ? "Equipped" : shownPet === "unicorn" ? "Preview" : "Owned"}`
                        : `Unicorn, locked until level ${unicorn.unlockLevel}`}
                      accessibilityState={{ selected: shownPet === "unicorn" }}
                      aria-selected={shownPet === "unicorn"}
                      onPress={() => (unicorn.owned ? choosePet(knownPet(unicorn.id)) : router.push("/profile/pet"))}
                      style={styles.item}
                    >
                      <View style={[styles.card, styles.petCard, shownPet === "unicorn" && styles.cardChosen]}>
                        <PetImage art="mini" cell={70 / 18} off={!unicorn.owned} />
                        <Pop show={!unicorn.owned || economy.pet === "unicorn"} style={styles.equipped}>
                          <Icon name={unicorn.owned ? "confirmed" : "lock"} size={18} color={unicorn.owned ? color.accent : color.textSecondary} />
                        </Pop>
                      </View>
                      <AppText variant="captionStrong" align="center" tone={shownPet === "unicorn" ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.itemName} chrome>Unicorn</AppText>
                    </Tap>
                  </Appear>
                  <View style={styles.shop}>
                    <FlatRow testID="open-pet" ruled rule={false} icon="info" title="What your unicorn does" height={56} onPress={() => router.push("/profile/pet")} />
                  </View>
                </>
              ) : (
              <>
              {/* design/journeys 25: 110 × 92 cards 10 apart, the name under each; the chosen one is raised and gold. */}
              <Appear key={slot}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.row, styles.itemRow]} contentContainerStyle={styles.items}>
                  {owned.map((item) => {
                    const equipped = saved[gear] === item.id;
                    const chosen = preview[gear] === item.id;
                    const source = item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward" : null;
                    return (
                      <Tap
                        key={item.id}
                        testID={`slot-${item.id}`}
                        accessibilityRole="button"
                        accessibilityLabel={[item.name, source, chosen && !equipped ? "Preview" : equipped ? "Equipped" : "Owned"].filter(Boolean).join(", ")}
                        accessibilityState={{ selected: chosen }}
                        aria-selected={chosen}
                        press="control"
                        onPress={() => {
                          haptics.selection();
                          choose(gear as keyof Look, item.id);
                        }}
                        style={styles.item}
                      >
                        <View style={[styles.card, chosen && styles.cardChosen]}>
                          <Image source={itemIcon(item.id)} resizeMode="contain" style={[styles.itemArt, pixelated]} accessibilityIgnoresInvertColors />
                          <Pop show={equipped} style={styles.equipped}>
                            <Icon name="confirmed" size={18} color={color.accent} />
                          </Pop>
                        </View>
                        <AppText variant="captionStrong" align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.itemName} chrome>
                          {item.name}
                        </AppText>
                      </Tap>
                    );
                  })}
                </ScrollView>
              </Appear>
              <View style={styles.shop}>
                <FlatRow testID="open-shop" ruled icon="shop" title="Shop" height={56} onPress={() => router.push("/profile/shop")} />
              </View>
              </>
              )}
            </>
          )}
          {lockedScene ? null : (
            <View style={styles.footer}>
              <View style={styles.actions}>
                <Button label={saving ? "Saving appearance…" : "Save appearance"} icon="check" disabled={!changed || saving} onPress={() => void save()} style={styles.grow} />
                <View style={styles.reset}>
                  <TextAction label="Reset" tone="textPrimary" disabled={(!changed && !scene) || saving} onPress={reset} />
                </View>
              </View>
            </View>
          )}
        </>
      )}
    </PushedScreen>
  );
}

const PET_OFFLINE = "Your unicorn’s place hasn’t changed. Reconnect and try again.";
const PET_CONFLICT = "Your pet was changed on another phone. Try again to use this choice.";
const SAVE_OFFLINE = "Couldn't save. Check your connection and try again.";
/** The face details in the order design/journeys P03 shows them. */
const FACE_DETAILS = ["none", "freckles", "blush", "glasses"] as const satisfies readonly (typeof CHARACTER_OPTIONS.detail)[number][];
const pixelated = { imageRendering: "pixelated" } as object;

const styles = StyleSheet.create({
  // design/journeys 21: the switch at 113, the scene 175, the part switch 416, then the part's own controls
  // (Masculine / Feminine 480, "Skin tone" 554, swatches 595) and Save at 670. PushedScreen adds 10 between blocks.
  sections: { marginTop: 0 },
  scene: { marginTop: 8 },
  // design/journeys E05: the scene at 118, the notice at 415, Try again at 552 and Discard preview at 627.
  failedScene: { marginTop: 7 },
  failedNotice: { marginTop: 43 },
  failedActions: { marginTop: 45, gap: 21 },
  chip: { position: "absolute", left: 12, top: 12 },
  parts: { marginTop: 12 },
  slots: { marginTop: 10 },
  base: { marginTop: 10 },
  heading: { marginTop: 20, marginLeft: 2, lineHeight: 27 },
  headingAfterTiles: { marginTop: 3 },
  row: { marginHorizontal: -20, flexGrow: 0 },
  tiles: { gap: 10, paddingHorizontal: 21, marginTop: 3 },
  swatchRow: { marginTop: 4, paddingHorizontal: 20 },
  facial: { marginTop: 0 },
  // design/journeys 25: cards at 475, names at 571, Shop at 600.
  itemRow: { marginTop: 7 },
  items: { gap: 10, paddingHorizontal: 20 },
  item: { width: 110 },
  petRow: { flexDirection: "row", gap: 10 },
  petCard: { justifyContent: "center", paddingTop: 0 },
  card: { height: 92, borderRadius: 14, backgroundColor: color.surfaceRaised, alignItems: "center", paddingTop: 8 },
  cardChosen: { backgroundColor: color.surfaceSelected },
  itemArt: { width: 74, height: 74 },
  itemName: { marginTop: 4, lineHeight: 23 },
  equipped: { position: "absolute", right: 8, top: 7 },
  shop: { marginTop: -4 },
  footer: { marginTop: "auto", paddingTop: 4, gap: 8 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginLeft: -1 },
  reset: { width: 92, alignItems: "center" },
  grow: { flex: 1 },
});
