// B01 to B08: the Backdrops section of Customize. A tile only previews; every showcase changes after the server saves.
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BACKDROPS, BACKDROP_NAMES, BACKDROP_UNLOCKS, unlockLabel, type BackdropId } from "../progression/rules";
import type { ProgressionView } from "../progression/types";
import { BACKDROP_THUMBS } from "../showcase/sources.generated";
import { AppText, Button, Icon, color, haptics, radius } from "../ui";
import { rows } from "./CollectionScreen";

export const ownsBackdrop = (progression: ProgressionView | null, id: BackdropId) =>
  id === "sunward" || !!progression?.honors.includes(`backdrop:${id}`);

export function BackdropSection({
  progression, saved, shown, onShow, changed, saving, error, onSave, onDiscard, onDone,
}: {
  progression: ProgressionView;
  saved: BackdropId;
  shown: BackdropId;
  onShow: (id: BackdropId) => void;
  changed: boolean;
  saving: boolean;
  error: string | null;
  onSave: () => void;
  onDiscard: () => void;
  onDone: () => void;
}) {
  const router = useRouter();
  const owned = ownsBackdrop(progression, shown);
  const unlock = BACKDROP_UNLOCKS[shown];
  const state = !owned ? "Locked" : shown === saved ? "Equipped" : "Owned";
  return (
    <>
      <View style={styles.nameRow}>
        <AppText variant="sheetTitle" style={styles.grow} accessibilityRole="header">
          {BACKDROP_NAMES[shown]}
        </AppText>
        <AppText variant="link" tone={state === "Equipped" ? "textSuccess" : "textSecondary"}>{state}</AppText>
      </View>
      {rows(BACKDROPS, 3).map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((id) => {
            const has = ownsBackdrop(progression, id);
            return (
              <Pressable
                key={id}
                testID={`backdrop-${id}`}
                accessibilityRole="button"
                accessibilityLabel={`${BACKDROP_NAMES[id]}, ${id === saved ? "equipped" : has ? "owned" : `locked, ${unlockLabel(id)}`}`}
                aria-selected={id === shown}
                accessibilityState={{ selected: id === shown }}
                onPress={() => {
                  haptics.selection();
                  onShow(id);
                }}
                style={styles.cell}
              >
                <View style={[styles.thumb, id === saved && styles.equipped, id === shown && id !== saved && styles.previewed]}>
                  <Image source={BACKDROP_THUMBS[id]} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
                  {id === saved || !has ? (
                    <View style={styles.badge}>
                      <Icon name={has ? "check" : "lock"} size={13} color={has ? color.success : color.textPrimary} />
                    </View>
                  ) : null}
                </View>
                <AppText variant="captionStrong" align="center" numberOfLines={1} chrome>
                  {BACKDROP_NAMES[id]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
      <AppText variant="link" tone="textSecondary" align="center" style={styles.note}>
        {!owned
          ? `${unlockLabel(shown)} · Preview only`
          : shown === saved
            ? "Shown wherever your character is featured."
            : `Saved look · ${BACKDROP_NAMES[saved]}`}
      </AppText>
      {error ? (
        <View style={styles.failure} testID="backdrop-failure">
          <AppText variant="cardTitle" accessibilityRole="alert" align="center">Couldn’t save your appearance</AppText>
          <AppText variant="caption" tone="textSecondary" align="center">{error} Your saved look hasn’t changed.</AppText>
          <Button label="Try again" icon="retry" onPress={onSave} loading={saving} />
          <Button variant="secondary" label="Discard preview" onPress={onDiscard} />
        </View>
      ) : !owned ? (
        <Button
          label={unlock.kind === "path" ? "View mastery" : "View level rewards"}
          icon={unlock.kind === "path" ? "compass" : "star"}
          onPress={() => router.push(unlock.kind === "path" ? `/mastery/${unlock.path}` : "/level-rewards")}
        />
      ) : changed ? (
        <Button label={saving ? "Saving appearance…" : "Save appearance"} icon="check" disabled={saving} onPress={onSave} />
      ) : (
        <Button variant="secondary" label="Done" icon="check" onPress={onDone} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  grow: { flex: 1 },
  row: { flexDirection: "row", gap: 10 },
  cell: { flex: 1, gap: 6 },
  thumb: { aspectRatio: 1.55, borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: color.strokeSheet },
  equipped: { borderWidth: 2, borderColor: color.success },
  previewed: { borderWidth: 2.5, borderColor: color.accent },
  image: { width: "100%", height: "100%" },
  badge: { position: "absolute", right: 5, top: 5, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceGlass },
  note: { marginVertical: 8 },
  failure: { gap: 8, padding: 14, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
});
