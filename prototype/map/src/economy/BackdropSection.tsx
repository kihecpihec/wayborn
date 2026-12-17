// B01 to B08: the Backdrops section of Customize (design/simplicity 22 and 72). A tile only previews; every
// showcase changes after the server saves. A locked scene shows what unlocks it instead of the list.
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BACKDROPS, BACKDROP_NAMES, BACKDROP_UNLOCKS, PATH_NAMES, levelXp, unlockLabel, type BackdropId } from "../progression/rules";
import type { ProgressionView } from "../progression/types";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, FlatRow, Icon, ProgressTrack, color, haptics } from "../ui";
import { grouped } from "./model";

export const ownsBackdrop = (progression: ProgressionView | null, id: BackdropId) =>
  id === "sunward" || !!progression?.honors.includes(`backdrop:${id}`);

export function BackdropSection({
  progression, saved, shown, onShow,
}: {
  progression: ProgressionView;
  saved: BackdropId;
  shown: BackdropId;
  onShow: (id: BackdropId) => void;
}) {
  const router = useRouter();
  const owned = ownsBackdrop(progression, shown);
  const unlock = BACKDROP_UNLOCKS[shown];
  const state = !owned ? "Locked" : shown === saved ? "Equipped" : "Preview";
  const heading = (
    <View style={[styles.nameRow, !owned && styles.lockedName]}>
      <AppText variant={owned ? "sceneName" : "profileLevel"} style={styles.grow} accessibilityRole="header">
        {BACKDROP_NAMES[shown]}
      </AppText>
      <AppText variant="link" tone={state === "Equipped" ? "textSuccess" : "textAccent"} testID="backdrop-state">{state}</AppText>
    </View>
  );
  if (!owned && unlock.kind !== "starter") {
    const path = unlock.kind === "path" ? unlock.path : null;
    const value = unlock.kind === "path" ? Math.min(progression.days[unlock.path], unlock.days) : progression.xp;
    const max = unlock.kind === "path" ? unlock.days : levelXp(unlock.level);
    const title = path ? PATH_NAMES[path] : "Level rewards";
    const detail = unlock.kind === "path" ? `${value} / ${unlock.days} days` : `${grouped(value)} / ${grouped(max)} XP · Level ${unlock.level}`;
    const open = () => router.push(path ? `/goals/mastery/${path}` : "/profile/level-rewards");
    return (
      <>
        {heading}
        <AppText variant="body" tone="textSecondary" testID="backdrop-locked" style={styles.lockedNote}>
          {`Preview only  ·  ${BACKDROP_NAMES[saved]} is still equipped.`}
        </AppText>
        <View style={styles.requirement}>
          <FlatRow testID="backdrop-requirement" title={title} detail={detail} height={72} onPress={open}
            leading={<Image source={path ? SYMBOL_ICONS[path] : SYMBOL_ICONS.expedition} resizeMode="contain" style={styles.badgeArt} accessibilityIgnoresInvertColors />} />
          <ProgressTrack value={value} max={max} label={`${BACKDROP_NAMES[shown]}, ${unlockLabel(shown)}`} />
        </View>
        <View style={styles.action}>
          <Button label={path ? "View mastery" : "View level rewards"} icon={path ? "compass" : "star"} onPress={open} />
        </View>
      </>
    );
  }
  return (
    <>
      {heading}
      <View style={styles.grid}>
        {BACKDROPS.map((id) => {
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
              <View style={styles.thumb}>
                <Image source={BACKDROP_THUMBS[id]} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
                {id === saved || !has ? (
                  <View style={styles.badge}>
                    <Icon name={has ? "check" : "lock"} size={14} color={has ? color.success : color.textPrimary} />
                  </View>
                ) : null}
                {id === shown ? <View pointerEvents="none" style={styles.selected} /> : null}
              </View>
              <AppText variant="chip" align="center" numberOfLines={1} chrome>
                {BACKDROP_NAMES[id]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: -3 },
  lockedName: { marginTop: 8 },
  lockedNote: { marginTop: 12 },
  grow: { flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10, marginTop: 8 },
  // Three to a row with 10 pt between them on a 350 pt column.
  cell: { width: "31.4%", gap: 3 },
  thumb: { aspectRatio: 1.64, borderRadius: 12, overflow: "hidden" },
  selected: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 12, borderWidth: 3, borderColor: color.accent },
  image: { width: "100%", height: "100%" },
  badge: { position: "absolute", right: 5, top: 5, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceGlass },
  requirement: { gap: 20, marginTop: 21 },
  badgeArt: { width: 50, height: 50, marginHorizontal: -3 },
  action: { marginTop: "auto", paddingTop: 16 },
});
