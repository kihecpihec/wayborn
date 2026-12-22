// B01 to B08: the Backdrops section of Customize (design/journeys 22 and 72). A tile only previews; every
// showcase changes after the server saves. A locked scene shows what unlocks it instead of the list.
import { Image, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BACKDROPS, BACKDROP_NAMES, BACKDROP_UNLOCKS, PATH_NAMES, levelXp, unlockLabel, type BackdropId } from "../progression/rules";
import type { ProgressionView } from "../progression/types";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, Button, Icon, Appear, Tap, color, haptics } from "../ui";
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
  // design/journeys 22, 72: the scene's name and its state on one line.
  const heading = (
    <View style={[styles.nameRow, !owned && styles.lockedName]}>
      <AppText variant="blockHeading" style={styles.name} accessibilityRole="header">{BACKDROP_NAMES[shown]}</AppText>
      <AppText variant="headNote" tone={state === "Equipped" ? "textSuccess" : state === "Preview" ? "textInfo" : "textSecondary"} testID="backdrop-state">{state}</AppText>
    </View>
  );
  if (!owned && unlock.kind !== "starter") {
    const path = unlock.kind === "path" ? unlock.path : null;
    const value = unlock.kind === "path" ? Math.min(progression.days[unlock.path], unlock.days) : progression.xp;
    const max = unlock.kind === "path" ? unlock.days : levelXp(unlock.level);
    const title = path ? PATH_NAMES[path] : "Level rewards";
    const detail = unlock.kind === "path" ? `${value} / ${unlock.days} days` : [`${grouped(value)} / ${grouped(max)} XP`, `Level ${unlock.level}`];
    const open = () => router.push(path ? `/goals/mastery/${path}` : "/profile/level-rewards");
    // design/journeys 72: what unlocks it and how far along the player is, then the way there.
    return (
      <>
        {heading}
        <View style={styles.lockedNote}>
          <AppText variant="explanation" tone="textSecondary" testID="backdrop-locked">
            {`Preview only. ${BACKDROP_NAMES[saved]} is still equipped.`}
          </AppText>
        </View>
        <View style={styles.requirement}>
          <ArtRow testID="backdrop-requirement" art={path ? SYMBOL_ICONS[path] : SYMBOL_ICONS.expedition} title={title} detail={detail} height={80} onPress={open}
            accessibilityLabel={`${title}, ${typeof detail === "string" ? detail : detail.join(", ")}, ${BACKDROP_NAMES[shown]}: ${unlockLabel(shown)}`} />
        </View>
        <View style={styles.action}>
          <Button label={path ? "View mastery" : "View level rewards"} icon={path ? "award" : "star"} onPress={open} />
        </View>
      </>
    );
  }
  // design/journeys 22: 110 × 66 scenes three to a row; the shown one in a gold frame, locked ones with a lock.
  return (
    <>
      {heading}
      <Appear style={styles.grid}>
        {BACKDROPS.map((id) => {
          const has = ownsBackdrop(progression, id);
          const shownHere = id === shown;
          return (
            <Tap
              press="control"
              key={id}
              testID={`backdrop-${id}`}
              accessibilityRole="button"
              accessibilityLabel={`${BACKDROP_NAMES[id]}, ${id === saved ? "equipped" : has ? "owned" : `locked, ${unlockLabel(id)}`}`}
              aria-selected={shownHere}
              accessibilityState={{ selected: shownHere }}
              onPress={() => {
                haptics.selection();
                onShow(id);
              }}
              style={styles.cell}
            >
              <View style={[styles.frame, shownHere && styles.frameShown]}>
                <View style={styles.thumb}>
                  <Image source={BACKDROP_THUMBS[id]} resizeMode="cover" style={[styles.image, { imageRendering: "pixelated" } as object]} accessibilityIgnoresInvertColors />
                  {has ? null : (
                    <View style={styles.badge}>
                      <Icon name="lock" size={14} color={color.textPrimary} />
                    </View>
                  )}
                </View>
              </View>
              <AppText variant="captionStrong" align="center" tone={shownHere ? "textAccent" : "textSecondary"} numberOfLines={1} style={styles.label} chrome>
                {BACKDROP_NAMES[id]}
              </AppText>
            </Tap>
          );
        })}
      </Appear>
    </>
  );
}

const styles = StyleSheet.create({
  // design/journeys 22: the name at 404, scenes at 452 and 551, names under them at 521 and 620.
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 0, marginHorizontal: 2 },
  name: { flex: 1, lineHeight: 29 },
  // design/journeys 72: the name at 415, the note 457 (53 pt), the requirement 530, the button 670.
  lockedName: { marginTop: 11 },
  lockedNote: { height: 53, marginTop: 3, marginHorizontal: 2, justifyContent: "center" },
  requirement: { marginTop: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 7, marginTop: 9 },
  cell: { width: 110 },
  frame: { margin: -3, padding: 0, borderRadius: 14, borderWidth: 3, borderColor: "transparent" },
  frameShown: { borderColor: color.accent },
  thumb: { width: 110, height: 66, borderRadius: 12, overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  badge: { position: "absolute", right: 6, top: 5, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: color.background },
  label: { marginTop: 3, marginHorizontal: -3, lineHeight: 23 },
  action: { marginTop: "auto", paddingTop: 16 },
});
