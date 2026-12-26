// Customize: Appearance (body, hair, face, details; free) in front of the mirror, Equipment (things you own) in the player's
// tent, both up close (design/places/characters 07 to 14), and Backdrops at their camp (design/places profile 18, 19). The
// body is chosen in the tent too, where all of it shows (design/places/characters/feminine/body-page.png). A choice only
// previews; Profile and the Map change after the server saves. One Save and one Reset cover all three.
import { useEffect, useState, type ReactNode } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BARE_HEAD, DEFAULT_LOOK, coversPants, coversShoes, isOnePiece, putOn, wears, withChanges, type Look } from "../avatar/appearance";
import {
  CHARACTER_OPTIONS,
  FACES,
  OPTION_NAMES,
  PIECES,
  swatch,
  type Avatar,
  type Character,
} from "../avatar/character";
import { cellFor } from "../avatar/itemCells";
import { EYES } from "../avatar/person";
import { BODY_TILE, PACK_TILE, bodyTileUri, faceTileUri, hairUri, packUri, shirtTile, shirtUri } from "../avatar/spriteUris";
import { PlaceRow, ShelfLabel, at, campArt, campGround } from "../places/Camp";
import { GearArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale } from "../places/PlaceScreen";
import { mirrorCloseArt, tentCloseArt } from "../places/Tent";
import { audio } from "../audio/audio";
import type { SoundId } from "../audio/catalog";
import { AppText, Button, Capsule, Icon, InfoNotice, Segmented, Swatch, Appear, Pop, Rule, Tap, color, haptics, placeThemes } from "../ui";
import { BackdropSection, ownsBackdrop } from "./BackdropSection";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { BACKDROPS, type BackdropId } from "../progression/rules";
import { knownPet, type PetId } from "../pets/art";
import { PetImage } from "../pets/PetArt";
import { useEconomy } from "./EconomyProvider";
import type { FlagId } from "../territory/flags";
import { FlagInTent, FlagSection } from "./FlagSection";
import { HairRow } from "./HairRow";
import { SLOTS, SLOT_LABELS, sameAvatar, sameLook } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CatalogItem, CosmeticSlot } from "./types";

type Section = "appearance" | "equipment" | "backdrops";
type Part = "body" | "hair" | "face" | "details";
const PARTS: Record<Part, { label: string; keys: readonly (keyof Character)[] }> = {
  body: { label: "Body", keys: ["base", "skin"] }, hair: { label: "Hair", keys: ["hair", "hairColour"] },
  face: { label: "Face", keys: ["face", "eyes"] }, details: { label: "Details", keys: ["facialHair", "detail"] },
};
/** What is under the pictures of frame 14. */
const FACE_NAMES: Record<string, string> = { none: "No beard", beard: "Beard", blush: "Blush" };
/** The top alone, where the outfit is named after all of it. */
const SHIRT_NAMES: Record<string, string> = { climber: "Climbing top", breeze_set: "Breeze shirt", spark_runner: "Spark shirt" };
/** What it is called while it hides something else. */
const COVERS: Record<string, string> = { meadow_dress: "dress", starlight_gown: "gown", overalls: "overalls", galaxy_coat: "coat" };
const rgb = ([r, g, b]: readonly number[]) => `rgb(${r}, ${g}, ${b})`;

export function CustomizeScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const saved = economy.look;
  const catalog = economy.state?.catalog ?? [];
  /** Unsaved choices only, so a refreshed saved look is never overwritten by an old preview. */
  const [changes, setChanges] = useState<Partial<Avatar>>({});
  const params = useLocalSearchParams<{ section?: string; backdrop?: string }>();
  const [section, setSection] = useState<Section>(params.section === "backdrops" ? "backdrops" : params.section === "pet" || params.section === "flag" ? "equipment" : "appearance");
  /** The previewed backdrop; null shows the saved one. A reward link may open on the scene it granted. */
  const [scene, setScene] = useState<BackdropId | null>(() => BACKDROPS.find((id) => id === params.backdrop) ?? null);
  const [part, setPart] = useState<Part>("body");
  const [slot, setSlot] = useState<CosmeticSlot | "pet" | "flag">(params.section === "pet" || params.section === "flag" ? params.section : "head");
  /** The shirt that came off for a dress: picking pants puts it back on. */
  const [shirt, setShirt] = useState<string | null>(null);
  /** Turned around, in the tent. Packs are chosen from behind. */
  const [behind, setBehind] = useState(false);
  const scale = useSceneScale();
  /** The previewed pet; undefined shows the saved one, null is "No pet". */
  const [petChoice, setPetChoice] = useState<PetId | null | undefined>(undefined);
  /** The previewed flag; null shows the saved one, or the green everyone starts with. */
  const [flagChoice, setFlagChoice] = useState<FlagId | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Brief confirmation after a save; the saved state itself shows no badge. */
  const [justSaved, setJustSaved] = useState(false);
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [justSaved]);
  const preview = withChanges(saved, changes);
  const savedScene = knownBackdrop(economy.backdrop);
  const shownScene = scene ?? savedScene;
  const sceneOwned = ownsBackdrop(economy.progression, shownScene);
  /** A locked scene is only ever a preview, so it is never part of a save. */
  const sceneChanged = shownScene !== savedScene && sceneOwned;
  const unicorn = economy.pets?.pets.find((entry) => entry.id === "unicorn") ?? null;
  const shownPet = petChoice === undefined ? economy.pet : petChoice;
  const petChanged = shownPet !== economy.pet;
  const lookChanged = !sameAvatar(preview, saved) || sceneChanged;
  const savedFlag = economy.flag ?? "green";
  const shownFlag = flagChoice ?? savedFlag;
  const flagChanged = shownFlag !== savedFlag;
  const changed = lookChanged || petChanged || flagChanged;
  const lockedScene = section === "backdrops" && !!economy.progression && !sceneOwned;
  const itemsChanged = !sameLook(preview, saved);
  const partChanged = (id: Part) => PARTS[id].keys.some((key) => preview[key] !== saved[key]);
  const parts = (Object.keys(PARTS) as Part[]).map((id) => ({ value: id, label: PARTS[id].label, marked: partChanged(id) }));
  const characterChanged = parts.some(({ marked }) => marked);
  const gear: CosmeticSlot = slot === "pet" || slot === "flag" ? "head" : slot;
  const owned = catalog.filter((item) => item.slot === gear && economy.owned.has(item.id));
  // A server from before the separate pieces has no pants or shoes.
  const slots = SLOTS.filter((value) => (value !== "pants" && value !== "shoes") || catalog.some((item) => item.slot === value));

  // The tent opens with a sound of its own, and every new choice answers the tap (AUDIO).
  useEffect(() => audio.play("tent-opens"), []);
  const choose = <K extends keyof Character>(key: K, value: Avatar[K]) => {
    if (preview[key] !== value) audio.play(CHOICE_SOUNDS[key]);
    setError(null);
    setJustSaved(false);
    setChanges((current) => ({ ...current, [key]: value }));
  };
  const wear = (itemId: string) => {
    const back = [shirt, saved.outfit].find((id) => id && !isOnePiece(id)) ?? DEFAULT_LOOK.outfit;
    // Here a shirt is only a shirt; the Shop puts on the whole outfit.
    const { head, outfit, pants, shoes, pack } = gear === "outfit" ? { ...preview, outfit: itemId } : putOn(preview, { slot: gear, itemId }, back);
    if (!sameLook({ ...preview, head, outfit, pants, shoes, pack }, preview)) audio.play(WEAR_SOUNDS[gear]);
    if (outfit !== preview.outfit && !isOnePiece(preview.outfit)) setShirt(preview.outfit);
    setError(null);
    setJustSaved(false);
    setChanges((current) => ({ ...current, head, outfit, pants, shoes, pack }));
  };
  const openSlot = (next: CosmeticSlot | "pet" | "flag") => {
    setSlot(next);
    setBehind(next === "pack");
  };

  /** A body or a face is chosen from the front. */
  const openPart = (next: Part) => {
    setPart(next);
    setBehind(false);
  };

  const reset = () => {
    setChanges({});
    setShirt(null);
    setScene(null);
    setPetChoice(undefined);
    setFlagChoice(null);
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
    const { head, outfit, pants, shoes, pack, base, skin, hair, hairColour, eyes, facialHair, detail, face } = preview;
    const result = !lookChanged ? { status: "ok" as const } : sceneChanged
      ? await economy.saveAppearance({ head, outfit, pants, shoes, pack, base, skin, hair, hairColour, eyes, facialHair, detail, face, backdrop: shownScene })
      : await economy.equip(preview);
    // The pet is its own save. If only that fails, the look above is already saved and the pet stays a preview.
    const petResult = result?.status === "ok" && petChanged ? await economy.savePet(shownPet) : null;
    // So is the flag.
    const flagResult = result?.status === "ok" && flagChanged ? await economy.saveFlag(shownFlag) : null;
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
      setPetChoice(undefined);
      if (flagChanged && flagResult?.status !== "ok") {
        haptics.failure();
        audio.play("not-now");
        setError(FLAG_OFFLINE);
        return;
      }
      haptics.confirmed();
      audio.play("wear-it");
      setFlagChoice(null);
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

  /** 12, 14: their own face, tile by tile. */
  const faces = (key: "face" | "facialHair" | "detail", ids: readonly string[], testPrefix: string, big = false) => ids.map((id) => {
    const chosen = preview[key] === id;
    return (
      <FaceTile key={id} testID={`${testPrefix}-${id}`} source={faceTileUri({ ...preview, [key]: id })} big={big} chosen={chosen}
        label={FACE_NAMES[id] ?? (OPTION_NAMES[key] as Record<string, string>)[id]}
        // Freckles, blush and glasses come off with a second tap.
        onPress={() => choose(key, (key === "detail" && chosen ? "none" : id) as never)} />
    );
  });
  // design/journeys 21, P02: 34 pt swatches every 57 pt; more colours scroll sideways.
  const swatches = (key: "skin" | "hairColour", ids: readonly string[], testPrefix: string) => (
    <Appear key={key}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.row, styles.swatchRow]}>
        {ids.map((id) => (
          <Swatch
            key={id}
            testID={`${testPrefix}-${id}`}
            colour={rgb(swatch(key, id))}
            // The colours of the skin have no heading.
            label={key === "skin" ? `Skin tone, ${OPTION_NAMES.skin[id as Avatar["skin"]]}` : (OPTION_NAMES[key] as Record<string, string>)[id]}
            selected={preview[key] === id}
            onPress={() => choose(key, id as never)}
          />
        ))}
      </ScrollView>
    </Appear>
  );
  /** Changing tabs or leaving drops a locked preview: it can never be saved. */
  const dropLocked = () => {
    if (!sceneOwned) setScene(null);
  };

  const atCamp = section === "backdrops" || (section === "equipment" && slot === "pet");
  const art = (anchor: number) => atCamp ? campArt({ look: preview, backdrop: shownScene, shelf: economy.shelf, pet: shownPet }, anchor)
    : section === "appearance" && part !== "body" ? mirrorCloseArt(preview, anchor) : tentCloseArt(preview, behind, anchor);
  /** The character on the rug, who can turn around. */
  const inTent = !atCamp && (section === "equipment" || part === "body");
  const fullPart = section === "appearance" && (part === "hair" || part === "body");
  const covered = COVERS[preview.outfit];
  // 11: what a dress does to pants, in place of the row under the tiles.
  const note = !covered || section !== "equipment" ? null
    : slot === "pants" && isOnePiece(preview.outfit) ? [`The ${covered} ${covered === "overalls" ? "are" : "is"} worn without pants.`, "Pick pants to put your shirt back on."]
    : slot === "pants" && coversPants(preview.outfit) || slot === "shoes" && coversShoes(preview.outfit) ? [`The ${covered} covers your ${slot}.`, "You’ll see them with another shirt."]
    : null;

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
              text={error === PET_OFFLINE || error === PET_CONFLICT || error === FLAG_OFFLINE ? error : error === SAVE_OFFLINE ? "Your saved look hasn’t changed. Reconnect and try again." : `${error} Your saved look hasn’t changed.`}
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
            setBehind(value === "equipment" && slot === "pack");
          }}
          options={[
            // A dot marks a section with an unsaved choice.
            { value: "appearance", label: "Appearance", marked: characterChanged },
            { value: "equipment", label: "Equipment", marked: itemsChanged || petChanged || flagChanged },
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
                onChange={openPart}
                options={parts}
              />
              {part === "body" ? (
                <>
                  <View style={styles.bodies}>
                    {CHARACTER_OPTIONS.base.map((id) => (
                      <BodyTile key={id} testID={`base-${id}`} label={OPTION_NAMES.base[id]} chosen={preview.base === id}
                        source={bodyTileUri(withChanges(saved, { ...changes, base: id }))} onPress={() => choose("base", id)} />
                    ))}
                  </View>
                  <View style={styles.skins}>{swatches("skin", CHARACTER_OPTIONS.skin, "skin")}</View>
                </>
              ) : part === "hair" ? (
                <>
                  <HairRow look={preview} onChoose={(id) => choose("hair", id)} />
                  <AppText variant="rewardValue" accessibilityRole="header" style={styles.heading}>Hair color</AppText>
                  {swatches("hairColour", CHARACTER_OPTIONS.hairColour, "haircolour")}
                </>
              ) : part === "face" ? (
                <Appear key="face">
                  {/* A server from before the faces can't save one. */}
                  {economy.progression ? [FACES.slice(0, 6), FACES.slice(6)].map((row, i) => <View key={i} style={[styles.faces, i > 0 && styles.facesNext]}>{faces("face", row, "face")}</View>) : null}
                  <View style={styles.eyes}>
                    <AppText variant="headNote" tone="textSecondary" accessibilityRole="header" chrome style={styles.eyesLabel}>Eyes</AppText>
                    {CHARACTER_OPTIONS.eyes.map((id) => (
                      <Swatch key={id} small testID={`eyes-${id}`} colour={rgb(EYES[id])} label={OPTION_NAMES.eyes[id]} selected={preview.eyes === id} onPress={() => choose("eyes", id)} />
                    ))}
                  </View>
                </Appear>
              ) : (
                <Appear key="details">
                  <View style={styles.faces}>{faces("facialHair", CHARACTER_OPTIONS.facialHair, "facial", true)}</View>
                  <View style={[styles.faces, styles.detailsNext]}>
                    {faces("detail", FACE_DETAILS, "detail", true)}
                    <View style={styles.noTile} />
                  </View>
                </Appear>
              )}
            </>
          ) : (
            <>
              <Segmented
                label="Item type"
                value={slot}
                onChange={openSlot}
                options={[
                  ...slots.map((value) => ({ value, label: value === "outfit" ? "Shirt" : SLOT_LABELS[value], marked: preview[value] !== saved[value] })),
                  ...(unicorn ? [{ value: "pet" as const, label: "Pet", marked: petChanged }] : []),
                  ...(economy.hasFlags ? [{ value: "flag" as const, label: "Flag", marked: flagChanged }] : []),
                ]}
              />
              {slot === "flag" ? (
                <FlagSection shown={shownFlag} saved={savedFlag} onShow={(id) => {
                  if (id !== shownFlag) audio.play("new-color");
                  setError(null);
                  setJustSaved(false);
                  setFlagChoice(id);
                }} />
              ) : slot === "pet" && unicorn ? (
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
                    <PetImage art="mini" cell={4} off={unicorn.owned ? false : "navy"} />
                  </ItemTile>
                </Appear>
              ) : (
                // 07 to 10: tiles of 110 × 86, 10 apart, the name under each; the chosen one is raised and gold. Shirts and packs as
                // they are worn, everything else as it lies there.
                <Appear key={slot}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.items}>
                    {owned.map((item) => {
                      const equipped = wears(saved, { slot: gear, itemId: item.id });
                      const chosen = wears(preview, { slot: gear, itemId: item.id });
                      const name = (gear === "outfit" && SHIRT_NAMES[item.id]) || item.name;
                      const source = item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward" : null;
                      return (
                        <ItemTile key={item.id} testID={`slot-${item.id}`} name={name} chosen={chosen} mark={equipped ? "confirmed" : null}
                          label={[name, source, chosen && !equipped ? "Preview" : equipped ? "Equipped" : "Owned"].filter(Boolean).join(", ")}
                          onPress={() => {
                            haptics.selection();
                            wear(item.id);
                          }}>
                          <Piece item={item} look={preview} />
                        </ItemTile>
                      );
                    })}
                  </ScrollView>
                </Appear>
              )}
              {note ? (
                <>
                  <Rule style={styles.tilesRule} />
                  <View testID="covered" accessible accessibilityLiveRegion="polite" accessibilityLabel={note.join(" ")} style={styles.note}>
                    <AppText variant="rowTitle">{note[0]}</AppText>
                    <AppText variant="sheetRow" tone="textSecondary">{note[1]}</AppText>
                  </View>
                </>
              ) : slot === "pet" ? (
                <>
                  <Rule style={styles.tilesRule} />
                  <PlaceRow testID="open-pet" icon="info" title="What your unicorn does" rule={false} onPress={() => router.push("/profile/pet")} />
                </>
              ) : null}
            </>
          )}
          {section === "equipment" && slot === "flag" ? <FlagInTent flag={shownFlag} headerEnd={144} /> : null}
          {inTent && economy.state ? (
            <Tap testID="turn-around" press="control" accessibilityRole="button" accessibilityLabel="Turn around"
              onPress={() => {
                haptics.selection();
                setBehind((now) => !now);
              }} style={[at(scale, 326, 366 - 144, 44, 44), styles.turn]}>
              <Icon name="turn" size={22} color={color.textPrimary} />
            </Tap>
          ) : null}
          {lockedScene || !economy.state ? null : (
            <View style={[styles.actions, fullPart && styles.actionsClose]}>
              <Button label={saving ? "Saving appearance…" : "Save appearance"} icon="check" disabled={!changed || saving} onPress={() => void save()} style={[styles.action, styles.grow]} />
              <Button variant="secondary" label="Reset" disabled={(!changed && !scene) || saving} onPress={reset} style={[styles.action, styles.quiet, styles.reset]} />
            </View>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

/** A thing on its tile (frames 07 to 10): the shirt on their own arms, the pack on their own back. */
function Piece({ item: { id, slot }, look }: { item: CatalogItem; look: Avatar }) {
  const drawn = (uri: string, { width, height }: { width: number; height: number }, cell: number) =>
    <Image source={{ uri }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: width * cell, height: height * cell }, pixelated]} />;
  // Their own hair says what they get back.
  if (id === BARE_HEAD) return <Image source={{ uri: hairUri(look, 4) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.ownHair, pixelated]} />;
  const worn = putOn<Look & Avatar>(look, { slot, itemId: id });
  if (slot === "outfit") {
    const tile = shirtTile(id);
    return drawn(shirtUri(worn), tile, Math.floor(105 / tile.width));
  }
  if (slot === "pack" && PIECES.onBack[id]) return drawn(packUri({ ...worn, head: BARE_HEAD }), PACK_TILE, 5);
  return <GearArt id={id} cell={cellFor(id, slot === "pants" ? 7 : slot === "shoes" ? 8 : 4, 100)} />;
}

/** The gold line round what is chosen. */
const Ring = ({ show, radius }: { show: boolean; radius: number }) => show ? <View style={[styles.ring, { borderRadius: radius + 2 }]} /> : null;

function FaceTile({ testID, source, label, chosen, big, onPress }: { testID: string; source: string; label: string; chosen: boolean; big: boolean; onPress: () => void }) {
  return (
    <Tap press="control" testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen }} aria-selected={chosen}
      onPress={() => {
        haptics.selection();
        onPress();
      }} style={big ? styles.faceBig : styles.face}>
      <View>
        <View style={[styles.faceCard, big && styles.faceCardBig]}>
          <Image source={{ uri: source }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[big ? styles.portraitBig : styles.portrait, pixelated]} />
        </View>
        <Ring show={chosen} radius={10} />
      </View>
      <View style={[styles.faceName, !big && styles.faceNameWide]}>
        <AppText variant={big ? "noteExtra" : "captionStrong"} align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={1} chrome>{label}</AppText>
      </View>
    </Tap>
  );
}

/** The player in one of the two bodies, on tiles of 170 × 104 at 480 with the names at 588. */
function BodyTile({ testID, source, label, chosen, onPress }: { testID: string; source: string; label: string; chosen: boolean; onPress: () => void }) {
  return (
    <Tap press="control" testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen }} aria-selected={chosen}
      onPress={() => {
        haptics.selection();
        onPress();
      }} style={styles.grow}>
      <View>
        <View style={[styles.bodyCard, chosen && styles.cardChosen]}>
          <Image source={{ uri: source }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: BODY_TILE.width * 4, height: BODY_TILE.height * 4 }, pixelated]} />
        </View>
        <Ring show={chosen} radius={12} />
      </View>
      <AppText variant="noteExtra" align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.bodyName} chrome>{label}</AppText>
    </Tap>
  );
}

function ItemTile({ testID, name, label, chosen, mark, onPress, children }: {
  testID: string; name: string; label: string; chosen: boolean; mark?: "confirmed" | "lock" | null; onPress: () => void; children: ReactNode;
}) {
  return (
    <Tap press="control" testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen }} aria-selected={chosen}
      onPress={onPress} style={styles.item}>
      <View>
        <View style={[styles.card, chosen && styles.cardChosen]}>
          {children}
          <Pop show={!!mark} style={styles.equipped}>
            <Icon name={mark ?? "confirmed"} size={20} color={mark === "lock" ? placeThemes.camp.textSecondary : color.accent} />
          </Pop>
        </View>
        <Ring show={chosen} radius={12} />
      </View>
      <AppText variant="noteExtra" align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.itemName} chrome>{name}</AppText>
    </Tap>
  );
}

/** What another one of each sounds like. */
const WEAR_SOUNDS: Record<CosmeticSlot, SoundId> = { head: "wear-hat", outfit: "wear-outfit", pants: "wear-outfit", shoes: "wear-outfit", pack: "wear-pack" };
const CHOICE_SOUNDS: Record<keyof Character, SoundId> = {
  base: "new-body", hair: "new-hair", facialHair: "new-hair",
  skin: "new-color", hairColour: "new-color", eyes: "new-color", face: "new-color", detail: "new-color",
};
const FLAG_OFFLINE = "Your flag hasn’t changed. Reconnect and try again.";
const PET_OFFLINE = "Your unicorn’s place hasn’t changed. Reconnect and try again.";
const PET_CONFLICT = "Your pet was changed on another phone. Try again to use this choice.";
const SAVE_OFFLINE = "Couldn't save. Check your connection and try again.";
const FACE_DETAILS = ["freckles", "blush", "glasses"] as const satisfies readonly (typeof CHARACTER_OPTIONS.detail)[number][];

const styles = StyleSheet.create({
  chip: { position: "absolute", left: 20, top: 10 },
  bodies: { flexDirection: "row", gap: 10, marginTop: 14 },
  bodyCard: { height: 104, borderRadius: 12, backgroundColor: placeThemes.camp.surface, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" },
  bodyName: { marginTop: 4 },
  // The colours at 626.
  skins: { marginTop: 6 },
  heading: { marginTop: 12 },
  row: { marginHorizontal: -20, flexGrow: 0 },
  swatchRow: { marginTop: 6, paddingHorizontal: 9 },
  // 12: the faces at 480 and 552, 52 × 44; "Eyes" and its colors 631 to 667. 14: 79 × 66 at 480 and 578.
  faces: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  facesNext: { marginTop: 9 },
  detailsNext: { marginTop: 12 },
  noTile: { width: 79 },
  face: { width: 52 },
  faceBig: { width: 79 },
  faceCard: { height: 44, borderRadius: 10, backgroundColor: placeThemes.camp.button, alignItems: "center", overflow: "hidden" },
  faceCardBig: { height: 66 },
  portrait: { width: 52, height: 44 },
  portraitBig: { width: 79, height: 66 },
  faceName: { marginTop: 3 },
  // "Surprised" is a little wider than its tile.
  faceNameWide: { width: 64, marginLeft: -6 },
  ring: { position: "absolute", left: -2, right: -2, top: -2, bottom: -2, borderWidth: 2, borderColor: color.accent, pointerEvents: "none" },
  eyes: { flexDirection: "row", alignItems: "center", marginTop: 7 },
  eyesLabel: { width: 51 },
  turn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.camp.background },
  note: { marginTop: 1, gap: 2 },
  // 07: the tiles at 480, their names 572. 11: the rule 608, the note 620.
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
  // The hair groups and the two bodies take the room above it.
  actionsClose: { paddingTop: 8 },
  action: { minHeight: 50 },
  quiet: { backgroundColor: placeThemes.camp.surface },
  reset: { width: 96, paddingHorizontal: 8 },
  failedActions: { marginTop: 32, gap: 12 },
  grow: { flex: 1 },
});
