// Customize (design/places profile 16 to 20): Appearance (body, hair, face; free) and Equipment (items you own) in the
// player's tent, Backdrops at their camp. A choice only previews; Profile and the Map change after the server saves. One
// Save and one Reset cover all three.
import { useEffect, useState, type ReactNode } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BARE_HEAD, type Look } from "../avatar/appearance";
import {
  CHARACTER_OPTIONS,
  OPTION_NAMES,
  sameCharacter,
  swatch,
  type Avatar,
  type Character,
} from "../avatar/character";
import { cellFor, onRail } from "../avatar/itemCells";
import { hairUri } from "../avatar/spriteUris";
import { PlaceRow, ShelfLabel, campArt, campGround } from "../places/Camp";
import { GearArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { tentArt } from "../places/Tent";
import { audio } from "../audio/audio";
import type { SoundId } from "../audio/catalog";
import { AppText, Button, Capsule, Icon, InfoNotice, OptionTile, Segmented, Swatch, Appear, Pop, Rule, Tap, color, haptics, placeThemes } from "../ui";
import { BackdropSection, ownsBackdrop } from "./BackdropSection";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { BACKDROPS, type BackdropId } from "../progression/rules";
import { knownPet, type PetId } from "../pets/art";
import { PetImage } from "../pets/PetArt";
import { useEconomy } from "./EconomyProvider";
import { HairRow } from "./HairRow";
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
  /** The last thing taken off in each slot: it hangs on the rail before anything else. */
  const [takenOff, setTakenOff] = useState<Partial<Look>>({});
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

  // The tent opens with a sound of its own, and every new choice answers the tap (AUDIO).
  useEffect(() => audio.play("tent-opens"), []);
  const choose = <K extends keyof Avatar>(key: K, value: Avatar[K]) => {
    if (key !== "palettes" && preview[key] !== value) audio.play(CHOICE_SOUNDS[key as keyof typeof CHOICE_SOUNDS]);
    setError(null);
    setJustSaved(false);
    setChanges((current) => ({ ...current, [key]: value }));
    if ((key === "head" || key === "outfit" || key === "pack") && preview[key] !== value) setTakenOff((current) => ({ ...current, [key]: preview[key] }));
  };

  const reset = () => {
    setChanges({});
    setTakenOff({});
    setScene(null);
    setPetChoice(undefined);
    setError(null);
  };
  const choosePet = (pet: PetId | null) => {
    haptics.selection();
    if (pet && pet !== shownPet) audio.play("pet-joins");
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
        audio.play("not-now");
        setError(petResult?.status === "conflict" ? PET_CONFLICT : PET_OFFLINE);
        return;
      }
      haptics.confirmed();
      audio.play("wear-it");
      setPetChoice(undefined);
      setJustSaved(true);
      return;
    }
    haptics.failure();
    audio.play("not-now");
    setError(
      result
        ? result.status === "invalid_character"
          ? "That appearance isn't available."
          : "That item isn't in your collection."
        : SAVE_OFFLINE,
    );
  };

  // design/journeys P02, P03: one row of 79 pt tiles, 10 apart; more options scroll sideways.
  const tiles = (key: keyof Character, ids: readonly string[], testPrefix: string) => (
    <Appear key={key}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.tiles}>
        {ids.map((id) => (
          <OptionTile
            key={id}
            testID={`${testPrefix}-${id}`}
            source={{ uri: hairUri({ ...preview, [key]: id }) }}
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
    <AppText variant="rewardValue" accessibilityRole="header" style={[styles.heading, afterTiles && styles.headingAfterTiles]}>{title}</AppText>
  );
  /** Changing tabs or leaving drops a locked preview: it can never be saved. */
  const dropLocked = () => {
    if (!sceneOwned) setScene(null);
  };

  /** Owned pieces of the chosen kind that aren't worn hang on the rail: what just came off, the saved one, then the newest. */
  const mine = owned.map((item) => item.id).reverse();
  const rail = onRail([...new Set([takenOff[gear], saved[gear], ...mine])].filter((id): id is string => !!id && id !== BARE_HEAD && id !== preview[gear] && mine.includes(id)));
  // Hair is chosen with the head bare. The hat that is worn waits on the chest.
  const choosingHair = section === "appearance" && part === "hair";
  const atCamp = section === "backdrops" || (section === "equipment" && slot === "pet");
  const art = (anchor: number) => atCamp ? campArt({ look: preview, backdrop: shownScene, shelf: economy.shelf, pet: shownPet }, anchor)
    : tentArt({ look: choosingHair ? { ...preview, head: BARE_HEAD } : preview, rail: section === "equipment" ? rail : undefined, chest: choosingHair && preview.head !== BARE_HEAD ? preview.head : null, anchor });

  // 20: a failed save keeps the preview in the scene and offers to retry or discard it.
  if (error && !lockedScene)
    return (
      <PlaceScreen testID="customize-screen" place="camp" headerPlace="camp" ground={campGround} art={art(100)} contentKey="failed"
        header={<PlaceNavHeader title="Appearance not saved" onBack={() => setError(null)} />}>
        {(bottom) => (
          <UnderScene from={448} headerEnd={100} bottom={bottom}>
            <InfoNotice
              alert
              icon="cloudOff"
              iconColor={placeThemes.camp.icon}
              minHeight={84}
              text={error === PET_OFFLINE || error === PET_CONFLICT ? error : error === SAVE_OFFLINE ? "Your saved look hasn’t changed. Reconnect and try again." : `${error} Your saved look hasn’t changed.`}
            />
            <View style={styles.failedActions}>
              <Button label="Try again" icon="retry" onPress={() => void save()} loading={saving} style={styles.action} />
              <Button variant="secondary" label="Discard preview" onPress={reset} style={[styles.action, styles.quiet]} />
            </View>
          </UnderScene>
        )}
      </PlaceScreen>
    );
  const header = (
    <PlaceNavHeader title="Customize" tight onBack={() => (lockedScene ? setScene(null) : router.canGoBack() ? router.back() : router.replace("/profile"))}>
      {economy.state ? (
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
      ) : null}
    </PlaceNavHeader>
  );
  return (
    <PlaceScreen testID="customize-screen" place="camp" headerPlace="campHeader" ground={campGround} art={art(economy.state ? 144 : 100)} header={header}>
      {(bottom) => (
        <UnderScene from={section === "backdrops" ? (lockedScene ? 424 : 418) : 422} headerEnd={economy.state ? 144 : 100} bottom={bottom}>
          {atCamp ? <ShelfLabel shelf={economy.shelf} headerEnd={144} /> : null}
          {justSaved ? <Capsule tone="success" label="Saved" icon="check" testID="stage-chip" style={styles.chip} /> : null}
          {!economy.state ? (
            <OfflineNotice />
          ) : section === "backdrops" && economy.progression ? (
            <BackdropSection
              progression={economy.progression}
              saved={savedScene}
              shown={shownScene}
              onShow={(id) => {
                if (id !== shownScene) audio.play("new-backdrop");
                setError(null);
                setJustSaved(false);
                setScene(id);
              }}
            />
          ) : section === "appearance" ? (
            <>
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
                  <HairRow look={preview} onChoose={(id) => choose("hair", id)} />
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
                  {heading("Eyes", true)}
                  {swatches("eyes", CHARACTER_OPTIONS.eyes, "eyes")}
                </>
              )}
            </>
          ) : (
            <>
              <Segmented
                label="Item type"
                value={slot}
                onChange={setSlot}
                options={[
                  ...SLOTS.map((value) => ({ value, label: SLOT_LABELS[value], marked: preview[value] !== saved[value] })),
                  ...(unicorn ? [{ value: "pet" as const, label: "Pet", marked: petChanged }] : []),
                ]}
              />
              {slot === "pet" && unicorn ? (
                // "No pet" and the unicorn on the equipment tiles, then what it does.
                <Appear style={[styles.items, styles.petRow]}>
                  <ItemTile testID="pet-none" name="No pet" chosen={shownPet === null} onPress={() => choosePet(null)}
                    label={`No pet${economy.pet === null ? ", Equipped" : shownPet === null ? ", Preview" : ""}`}>
                    <Icon name="block" size={26} color={placeThemes.camp.textSecondary} />
                  </ItemTile>
                  <ItemTile testID="pet-unicorn" name={unicorn.givenName ?? "Unicorn"} chosen={shownPet === "unicorn"}
                    mark={!unicorn.owned ? "lock" : economy.pet === "unicorn" ? "confirmed" : null}
                    label={unicorn.owned
                      ? `${unicorn.givenName ?? "Unicorn"}, ${economy.pet === "unicorn" ? "Equipped" : shownPet === "unicorn" ? "Preview" : "Owned"}`
                      : `Unicorn, locked until level ${unicorn.unlockLevel}`}
                    onPress={() => (unicorn.owned ? choosePet(knownPet(unicorn.id)) : router.push("/profile/pet"))}>
                    <PetImage art="mini" cell={4} off={!unicorn.owned} />
                  </ItemTile>
                </Appear>
              ) : (
                // 17: tiles of 110 × 86, 10 apart, the name under each; the chosen one is raised and gold.
                <Appear key={slot}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.items}>
                    {owned.map((item) => {
                      const equipped = saved[gear] === item.id;
                      const chosen = preview[gear] === item.id;
                      const source = item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward" : null;
                      return (
                        <ItemTile key={item.id} testID={`slot-${item.id}`} name={item.name} chosen={chosen} mark={equipped ? "confirmed" : null}
                          label={[item.name, source, chosen && !equipped ? "Preview" : equipped ? "Equipped" : "Owned"].filter(Boolean).join(", ")}
                          onPress={() => {
                            haptics.selection();
                            choose(gear as keyof Look, item.id);
                          }}>
                          {item.id === BARE_HEAD
                            // Their own hair says what they get back.
                            ? <Image source={{ uri: hairUri(preview, 4) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.ownHair, pixelated]} />
                            : <GearArt id={item.id} cell={cellFor(item.id, 4, 100)} />}
                        </ItemTile>
                      );
                    })}
                  </ScrollView>
                </Appear>
              )}
              {slot === "pet" ? (
                <>
                  <Rule style={styles.tilesRule} />
                  <PlaceRow testID="open-pet" icon="info" title="What your unicorn does" rule={false} onPress={() => router.push("/profile/pet")} />
                </>
              ) : null}
            </>
          )}
          {lockedScene || !economy.state ? null : (
            <View style={[styles.actions, choosingHair && styles.actionsClose]}>
              <Button label={saving ? "Saving appearance…" : "Save appearance"} icon="check" disabled={!changed || saving} onPress={() => void save()} style={[styles.action, styles.grow]} />
              <Button variant="secondary" label="Reset" disabled={(!changed && !scene) || saving} onPress={reset} style={[styles.action, styles.quiet, styles.reset]} />
            </View>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

function ItemTile({ testID, name, label, chosen, mark, onPress, children }: {
  testID: string; name: string; label: string; chosen: boolean; mark?: "confirmed" | "lock" | null; onPress: () => void; children: ReactNode;
}) {
  return (
    <Tap press="control" testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen }} aria-selected={chosen}
      onPress={onPress} style={styles.item}>
      <View style={[styles.card, chosen && styles.cardChosen]}>
        {children}
        <Pop show={!!mark} style={styles.equipped}>
          <Icon name={mark ?? "confirmed"} size={20} color={mark === "lock" ? placeThemes.camp.textSecondary : color.accent} />
        </Pop>
      </View>
      <AppText variant="noteExtra" align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.itemName} chrome>{name}</AppText>
    </Tap>
  );
}

/** What each part of the character sounds like when another one is chosen. */
const CHOICE_SOUNDS: Record<Exclude<keyof Avatar, "palettes">, SoundId> = {
  head: "wear-hat", outfit: "wear-outfit", pack: "wear-pack", base: "new-body", hair: "new-hair", facialHair: "new-hair",
  skin: "new-color", hairColour: "new-color", eyes: "new-color", detail: "new-color",
};
const PET_OFFLINE = "Your unicorn’s place hasn’t changed. Reconnect and try again.";
const PET_CONFLICT = "Your pet was changed on another phone. Try again to use this choice.";
const SAVE_OFFLINE = "Couldn't save. Check your connection and try again.";
/** The face details in the order design/journeys P03 shows them. */
const FACE_DETAILS = ["none", "freckles", "blush", "glasses"] as const satisfies readonly (typeof CHARACTER_OPTIONS.detail)[number][];

const styles = StyleSheet.create({
  // design/places profile 16: the part switch at 422, Masculine / Feminine 476, "Skin tone" 540, its colours 572.
  chip: { position: "absolute", left: 20, top: 10 },
  base: { marginTop: 10 },
  heading: { marginTop: 20 },
  headingAfterTiles: { marginTop: 12 },
  row: { marginHorizontal: -20, flexGrow: 0 },
  tiles: { gap: 10, paddingHorizontal: 20, marginTop: 14 },
  swatchRow: { marginTop: 6, paddingHorizontal: 9 },
  facial: { marginTop: 8 },
  // 17: the tiles at 480, their names 572, the rule 608, Shop 614.
  items: { gap: 10, paddingHorizontal: 20, paddingTop: 14 },
  petRow: { flexDirection: "row", paddingHorizontal: 0 },
  item: { width: 110 },
  card: { height: 86, borderRadius: 12, backgroundColor: placeThemes.camp.surface, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  cardChosen: { backgroundColor: placeThemes.camp.button },
  /** 21 x 17 drawn pixels at 4 pt, standing on the tile's edge. */
  ownHair: { position: "absolute", bottom: 0, width: 84, height: 68 },
  itemName: { marginTop: 6 },
  equipped: { position: "absolute", right: 6, top: 6 },
  tilesRule: { marginTop: 19, marginBottom: 5 },
  // Save 244 and Reset 96 at 684; 20: Try again at 564 and Discard preview at 626.
  actions: { flexDirection: "row", gap: 10, marginTop: "auto", paddingTop: 16 },
  // The hair groups take the room above it.
  actionsClose: { paddingTop: 8 },
  action: { minHeight: 50 },
  quiet: { backgroundColor: placeThemes.camp.surface },
  reset: { width: 96, paddingHorizontal: 8 },
  failedActions: { marginTop: 32, gap: 12 },
  grow: { flex: 1 },
});
