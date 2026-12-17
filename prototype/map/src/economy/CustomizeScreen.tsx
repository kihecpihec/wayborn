// COS-01 / COS-01b / COS-05..07 Customize: Appearance (body, hair, face; free), Equipment (items you own) and
// Backdrops (design/simplicity 21, 22, 25, 72). A choice only previews; Profile and the Map change after the server
// saves. One Save and one Reset cover all three.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon, miniSprite } from "../avatar/sprites";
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
import { AppText, Button, Capsule, FlatRow, Icon, OptionTile, Segmented, Swatch, TextAction, color, haptics } from "../ui";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BackdropSection, ownsBackdrop } from "./BackdropSection";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { BACKDROPS, type BackdropId } from "../progression/rules";
import { useEconomy } from "./EconomyProvider";
import { SLOTS, SLOT_LABELS, sameAvatar, sameLook } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CosmeticSlot } from "./types";

type Section = "appearance" | "equipment" | "backdrops";
type Part = "body" | "hair" | "face";
const rgb = ([r, g, b]: readonly number[]) => `rgb(${r}, ${g}, ${b})`;
/** A tick that reads on a light or a dark swatch. */
const tickOn = ([r, g, b]: readonly number[]) => (r * 0.299 + g * 0.587 + b * 0.114 > 110 ? color.background : "#ffffff");

export function CustomizeScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const saved = economy.look;
  const catalog = economy.state?.catalog ?? [];
  /** Unsaved choices only, so a refreshed saved look is never overwritten by an old preview. */
  const [changes, setChanges] = useState<Partial<Avatar>>({});
  const params = useLocalSearchParams<{ section?: string; backdrop?: string }>();
  const [section, setSection] = useState<Section>(params.section === "backdrops" ? "backdrops" : "appearance");
  /** The previewed backdrop; null shows the saved one. A reward link may open on the scene it granted. */
  const [scene, setScene] = useState<BackdropId | null>(() => BACKDROPS.find((id) => id === params.backdrop) ?? null);
  const [part, setPart] = useState<Part>("body");
  const [slot, setSlot] = useState<CosmeticSlot>("head");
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
  const changed = !sameAvatar(preview, saved) || sceneChanged;
  const lockedScene = section === "backdrops" && !!economy.progression && !sceneOwned;
  const itemsChanged = !sameLook(preview, saved);
  const characterChanged = !sameCharacter(preview, saved);
  const owned = catalog.filter((item) => item.slot === slot && economy.owned.has(item.id));

  const choose = <K extends keyof Avatar>(key: K, value: Avatar[K]) => {
    setError(null);
    setJustSaved(false);
    setChanges((current) => ({ ...current, [key]: value }));
  };

  const reset = () => {
    setChanges({});
    setScene(null);
    setError(null);
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    const { head, outfit, pack, base, skin, hair, hairColour, eyes, facialHair, detail } = preview;
    const result = sceneChanged
      ? await economy.saveAppearance({ head, outfit, pack, base, skin, hair, hairColour, eyes, facialHair, detail, backdrop: shownScene })
      : await economy.equip(preview);
    setSaving(false);
    if (result?.status === "ok") {
      haptics.confirmed();
      setChanges({});
      setScene(null);
      setJustSaved(true);
      return;
    }
    haptics.failure();
    setError(
      result
        ? result.status === "invalid_character"
          ? "That appearance isn't available."
          : "That item isn't in your collection."
        : "Couldn't save. Check your connection and try again.",
    );
  };

  /** A portrait with one option applied, drawn with the rest of the preview and a bare head. */
  const tile = (key: keyof Character, id: string, size: 3 | 5 = 3) => portraitUri({ ...preview, [key]: id, head: BARE_HEAD }, size);

  const tiles = (key: keyof Character, ids: readonly string[], testPrefix: string) => (
    <View style={styles.tileGrid}>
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
    </View>
  );
  const swatches = (key: "skin" | "hairColour" | "eyes", ids: readonly string[], testPrefix: string) =>
    ids.map((id) => (
      <Swatch
        key={id}
        testID={`${testPrefix}-${id}`}
        colour={rgb(swatch(key, id))}
        checkColour={tickOn(swatch(key, id))}
        label={(OPTION_NAMES[key] as Record<string, string>)[id]}
        selected={preview[key] === id}
        onPress={() => choose(key, id as never)}
      />
    ));
  const heading = (title: string) => (
    <AppText variant="cardTitle" accessibilityRole="header">{title}</AppText>
  );
  /** Changing tabs or leaving drops a locked preview: it can never be saved. */
  const dropLocked = () => {
    if (!sceneOwned) setScene(null);
  };

  return (
    <PushedScreen
      title="Customize"
      testID="customize-screen"
      onBack={() => (lockedScene ? setScene(null) : router.back())}
      accessory={section === "backdrops" ? undefined : (
        <Image source={miniSprite(preview)} resizeMode="contain" style={styles.proof} accessibilityRole="image"
          accessibilityLabel="On map preview" testID="map-preview" />
      )}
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
            { value: "equipment", label: "Equipment", marked: itemsChanged },
            ...(economy.progression ? [{ value: "backdrops" as const, label: "Backdrops" }] : []),
          ]}
        />
        </View>
      ) : null}
      <SceneShowcase look={preview} backdrop={shownScene} bareHead={section === "appearance"} containerStyle={styles.scene}>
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
                  <View style={styles.pair}>
                    {CHARACTER_OPTIONS.base.map((id) => {
                      const chosen = preview.base === id;
                      return (
                        <Pressable
                          key={id}
                          testID={`base-${id}`}
                          accessibilityRole="button"
                          accessibilityLabel={OPTION_NAMES.base[id]}
                          accessibilityState={{ selected: chosen }}
                          aria-selected={chosen}
                          onPress={() => {
                            haptics.selection();
                            choose("base", id);
                          }}
                          style={({ pressed }) => [styles.body, pressed && styles.pressed]}
                        >
                          <Image source={{ uri: portraitUri({ ...preview, base: id }, 12) }} style={styles.portrait} accessibilityIgnoresInvertColors />
                          <View style={styles.bodyName}>
                            <AppText variant="link" tone={chosen ? "textAccent" : "textSecondary"} chrome>{OPTION_NAMES.base[id]}</AppText>
                            {chosen ? <Icon name="check" size={20} color={color.accent} /> : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.skin}>
                    {heading("Skin tone")}
                    <View style={styles.swatches}>{swatches("skin", CHARACTER_OPTIONS.skin, "skin")}</View>
                  </View>
                </>
              ) : part === "hair" ? (
                <>
                  {heading("Hairstyle")}
                  {tiles("hair", CHARACTER_OPTIONS.hair, "hair")}
                  {heading("Hair colour")}
                  <View style={styles.swatchRows}>{swatches("hairColour", CHARACTER_OPTIONS.hairColour, "haircolour")}</View>
                </>
              ) : (
                <>
                  {heading("Eyes")}
                  <View style={styles.swatchRows}>{swatches("eyes", CHARACTER_OPTIONS.eyes, "eyes")}</View>
                  {heading("Facial hair")}
                  {tiles("facialHair", CHARACTER_OPTIONS.facialHair, "facial")}
                  {heading("Detail")}
                  {tiles("detail", CHARACTER_OPTIONS.detail, "detail")}
                </>
              )}
            </>
          ) : (
            <>
              <Segmented
                label="Item type"
                value={slot}
                onChange={setSlot}
                options={SLOTS.map((value) => ({ value, label: SLOT_LABELS[value], marked: preview[value] !== saved[value] }))}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.itemScroll} contentContainerStyle={styles.items}>
                {owned.map((item) => {
                  const equipped = saved[slot] === item.id;
                  const chosen = preview[slot] === item.id;
                  const source = item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward" : null;
                  return (
                    <Pressable
                      key={item.id}
                      testID={`slot-${item.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={[item.name, source, chosen && !equipped ? "Preview" : equipped ? "Equipped" : "Owned"].filter(Boolean).join(", ")}
                      accessibilityState={{ selected: chosen }}
                      aria-selected={chosen}
                      onPress={() => {
                        haptics.selection();
                        choose(slot as keyof Look, item.id);
                      }}
                      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
                    >
                      <Image source={itemIcon(item.id)} resizeMode="contain" style={styles.itemArt} accessibilityIgnoresInvertColors />
                      {equipped ? (
                        <View style={styles.equipped}>
                          <Icon name="check" size={18} color={chosen ? color.accent : color.success} />
                        </View>
                      ) : null}
                      <AppText variant="linkSmall" align="center" tone={chosen ? "textAccent" : "textPrimary"} numberOfLines={2} chrome>
                        {item.name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <View style={styles.shop}>
                <FlatRow testID="open-shop" icon="shop" title="Shop" onPress={() => router.push("/profile/shop")} />
              </View>
            </>
          )}
          {lockedScene ? null : error && section === "backdrops" ? (
            <View style={styles.failure} testID="backdrop-failure">
              <AppText variant="cardTitle" accessibilityRole="alert" align="center">Couldn’t save your appearance</AppText>
              <AppText variant="caption" tone="textSecondary" align="center">{error} Your saved look hasn’t changed.</AppText>
              <Button label="Try again" icon="retry" onPress={() => void save()} loading={saving} />
              <Button variant="secondary" label="Discard preview" onPress={reset} />
            </View>
          ) : (
            <View style={styles.footer}>
              {error ? (
                <AppText accessibilityRole="alert" tone="textDanger" align="center">
                  {error}
                </AppText>
              ) : null}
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

const styles = StyleSheet.create({
  proof: { width: 38, height: 43 },
  sections: { marginTop: -5 },
  scene: { marginTop: 11, marginBottom: 7 },
  chip: { position: "absolute", left: 12, top: 12 },
  pressed: { opacity: 0.82 },
  pair: { flexDirection: "row", marginTop: 1 },
  body: { flex: 1, alignItems: "center", gap: 6 },
  portrait: { width: 68, height: 68 },
  bodyName: { flexDirection: "row", alignItems: "center", gap: 14 },
  skin: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 4, marginTop: 22 },
  swatches: { flexDirection: "row", flexWrap: "wrap", marginRight: -6 },
  swatchRows: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -7 },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  // Three items across the screen; a longer row scrolls and shows the edge of the next one.
  // A horizontal ScrollView grows by default; the Shop row sits right under the items.
  itemScroll: { marginHorizontal: -5, flexGrow: 0 },
  items: { paddingTop: 3 },
  shop: { marginTop: 11 },
  item: { width: 120, alignItems: "center" },
  itemArt: { width: 86, height: 86 },
  equipped: { position: "absolute", right: 12, top: 4 },
  footer: { marginTop: "auto", paddingTop: 16, gap: 8 },
  actions: { flexDirection: "row", alignItems: "center" },
  reset: { width: 106, alignItems: "center" },
  grow: { flex: 1 },
  failure: { marginTop: "auto", gap: 8, paddingTop: 16 },
});
