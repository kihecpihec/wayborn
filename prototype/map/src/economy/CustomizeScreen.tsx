// COS-01 Customize avatar. A tile only previews; Profile and the Map change after the server saves.
import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { largeSprite, miniSprite, itemIcon } from "../avatar/sprites";
import type { Look } from "../avatar/appearance";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, AvatarWorldPresence, Button, Capsule, Icon, ItemTile, Segmented, color, haptics, radius } from "../ui";
import { AvatarStage } from "./AvatarStage";
import { useEconomy } from "./EconomyProvider";
import { SLOTS, SLOT_LABELS, lookLabel, sameLook } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { CosmeticSlot } from "./types";

export function CustomizeScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const saved = economy.look;
  const catalog = economy.state?.catalog ?? [];
  /** Unsaved choices only, so a refreshed saved look is never overwritten by an old preview. */
  const [changes, setChanges] = useState<Partial<Look>>({});
  const [slot, setSlot] = useState<CosmeticSlot>("head");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview: Look = { ...saved, ...changes };
  const changed = !sameLook(preview, saved);
  const selected = catalog.find((item) => item.id === preview[slot]);
  const owned = catalog.filter((item) => item.slot === slot && economy.owned.has(item.id));

  const save = async () => {
    setSaving(true);
    setError(null);
    const result = await economy.equip(preview);
    setSaving(false);
    if (result?.status === "ok") {
      haptics.confirmed();
      setChanges({});
      return;
    }
    haptics.failure();
    setError(result ? "That item isn't in your collection." : "Couldn't save. Check your connection and try again.");
  };

  return (
    <PushedScreen title="Customize" testID="customize-screen" onBack={() => router.back()}>
      <AvatarStage
        look={preview}
        chip={changed ? { label: "Preview · not saved", icon: "show" } : { label: "Equipped · Saved", icon: "check" }}
      />
      {!economy.state ? (
        <OfflineNotice />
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
                    setError(null);
                    setChanges((current) => ({ ...current, [slot]: item.id }));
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
            <Capsule label="Owned" icon="owned" />
          </View>
          <View style={styles.actions}>
            <Button label="Save appearance" icon="check" disabled={!changed} loading={saving} onPress={() => void save()} style={styles.grow} />
            <Button variant="secondary" label="Reset" disabled={!changed || saving} onPress={() => setChanges({})} />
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
