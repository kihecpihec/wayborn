// COS-01 / COS-01b / COS-05..07 Customize: Appearance (body, hair, face; free) and Equipment (items you own). A tile only
// previews; Profile and the Map change after the server saves. One Save and one Reset cover both sections.
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { itemIcon, largeSprite, miniSprite } from "../avatar/sprites";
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
import { AppText, AvatarWorldPresence, Button, Capsule, Icon, ItemTile, OptionTile, Segmented, Swatch, color, haptics, radius } from "../ui";
import { AvatarStage } from "./AvatarStage";
import { BackdropSection, ownsBackdrop } from "./BackdropSection";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import type { BackdropId } from "../progression/rules";
import { useEconomy } from "./EconomyProvider";
import { SLOTS, SLOT_LABELS, lookLabel, sameAvatar, sameLook } from "./model";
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
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(params.section === "backdrops" ? "backdrops" : "appearance");
  /** The previewed backdrop; null shows the saved one. */
  const [scene, setScene] = useState<BackdropId | null>(null);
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
  const itemsChanged = !sameLook(preview, saved);
  const characterChanged = !sameCharacter(preview, saved);
  const selected = catalog.find((item) => item.id === preview[slot]);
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
  const swatches = (key: "skin" | "hairColour" | "eyes", ids: readonly string[], testPrefix: string) => (
    <View style={styles.swatches}>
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
    </View>
  );
  const heading = (title: string, key: keyof Character) => (
    <AppText variant="sectionHeader">{`${title} · ${(OPTION_NAMES[key] as Record<string, string>)[preview[key]]}`}</AppText>
  );

  return (
    <PushedScreen title="Customize" testID="customize-screen" onBack={() => router.back()}>
      {economy.state ? (
        <Segmented
          label="Customize section"
          value={section}
          onChange={setSection}
          options={[
            { value: "appearance", label: "Appearance", marked: characterChanged },
            { value: "equipment", label: "Equipment", marked: itemsChanged },
            ...(economy.progression ? [{ value: "backdrops" as const, label: "Backdrops" }] : []),
          ]}
        />
      ) : null}
      <AvatarStage
        look={preview}
        backdrop={shownScene}
        stage={section === "backdrops" ? "picker" : "wardrobe"}
        bareHead={section === "appearance"}
        chip={section === "backdrops"
          ? shownScene === savedScene && !changed
            ? { label: "Equipped", tone: "success" }
            : { label: "Preview", tone: "accent" }
          : changed ? { label: "Preview · not saved", icon: "show" } : justSaved ? { label: "Saved", icon: "check" } : null}
      />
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
              changed={changed}
              saving={saving}
              error={error}
              onSave={() => void save()}
              onDiscard={reset}
              onDone={() => router.back()}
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
                  <AppText variant="sectionHeader">Base character</AppText>
                  <View style={styles.pair}>
                    {CHARACTER_OPTIONS.base.map((id) => (
                      <OptionTile
                        key={id}
                        testID={`base-${id}`}
                        size="large"
                        showLabel
                        source={{ uri: tile("base", id, 5) }}
                        label={OPTION_NAMES.base[id]}
                        selected={preview.base === id}
                        onPress={() => choose("base", id)}
                      />
                    ))}
                  </View>
                  {heading("Skin tone", "skin")}
                  {swatches("skin", CHARACTER_OPTIONS.skin, "skin")}
                </>
              ) : part === "hair" ? (
                <>
                  {heading("Hairstyle", "hair")}
                  {tiles("hair", CHARACTER_OPTIONS.hair, "hair")}
                  {heading("Hair colour", "hairColour")}
                  {swatches("hairColour", CHARACTER_OPTIONS.hairColour, "haircolour")}
                </>
              ) : (
                <>
                  {heading("Eyes", "eyes")}
                  {swatches("eyes", CHARACTER_OPTIONS.eyes, "eyes")}
                  {heading("Facial hair", "facialHair")}
                  {tiles("facialHair", CHARACTER_OPTIONS.facialHair, "facial")}
                  {heading("Detail", "detail")}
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
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.slots}>
                {owned.map((item) => {
                  const equipped = saved[slot] === item.id;
                  const previewed = !equipped && preview[slot] === item.id;
                  return (
                    <ItemTile
                      key={item.id}
                      testID={`slot-${item.id}`}
                      size="small"
                      source={itemIcon(item.id)}
                      name={item.name}
                      state={previewed ? "preview" : equipped ? "equipped" : "owned"}
                      caption={previewed ? "Preview" : equipped ? "Equipped" : "Owned"}
                      onPress={() => {
                        haptics.selection();
                        choose(slot as keyof Look, item.id);
                      }}
                    />
                  );
                })}
                <Pressable
                  testID="open-shop"
                  accessibilityRole="button"
                  accessibilityLabel="Shop"
                  onPress={() => router.push("/profile/shop")}
                  style={styles.shopTile}
                >
                  <Icon name="shop" size={24} color={color.accent} />
                  <AppText variant="captionStrong" tone="textAccent" chrome>
                    Shop
                  </AppText>
                </Pressable>
              </ScrollView>
              <View style={styles.nameRow}>
                <AppText variant="sheetTitle" style={styles.grow}>
                  {selected?.name ?? ""}
                </AppText>
                <Capsule label={selected?.source === "founder" ? "Founder reward" : selected?.source === "season" ? "Season reward" : "Owned"} icon="owned" />
              </View>
            </>
          )}
          {section === "backdrops" ? null : (
            <>
          <View style={styles.actions}>
            <Button label="Save appearance" icon="check" disabled={!changed} loading={saving} onPress={() => void save()} style={styles.grow} />
            <Button variant="secondary" label="Reset" disabled={(!changed && !scene) || saving} onPress={reset} />
          </View>
          {error ? (
            <AppText accessibilityRole="alert" tone="textDanger" align="center">
              {error}
            </AppText>
          ) : null}
          <View style={styles.active} testID="active-look">
            <View style={styles.grow}>
              <AppText variant="overline" tone="textTertiary">
                Active now · saved
              </AppText>
              <AppText variant="link">{lookLabel(saved, catalog)}</AppText>
              <AppText variant="caption" tone="textSecondary">
                Profile and map keep this until you save
              </AppText>
            </View>
            <Image source={largeSprite(saved)} resizeMode="contain" style={styles.activeCharacter} />
            <AvatarWorldPresence source={miniSprite(saved)} decorative />
          </View>
            </>
          )}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  slots: { gap: 12, paddingVertical: 2 },
  shopTile: {
    width: 76,
    height: 76,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#ffffff4d",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pair: { flexDirection: "row", gap: 12 },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  swatches: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", gap: 12 },
  grow: { flex: 1 },
  active: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: color.surfaceRaised,
  },
  activeCharacter: { width: 42, height: 52 },
});
