// The Backdrops section of Customize (design/places profile 18, 19). A view only previews; every camp changes after the
// server saves. A locked scene shows what unlocks it instead of the list.
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { BACKDROPS, BACKDROP_NAMES, BACKDROP_UNLOCKS, PATH_NAMES, levelXp, unlockLabel, type BackdropId } from "../progression/rules";
import type { ProgressionView } from "../progression/types";
import { GearCard, PixelArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, Icon, Appear, ProgressTrack, Tap, color, haptics, placeThemes } from "../ui";
import { grouped } from "./model";

const VIEWS: Record<BackdropId, ImageSourcePropType> = {
  sunward: require("../../assets/places/profile/view-sunward.png"),
  beacon: require("../../assets/places/profile/view-beacon.png"),
  frost: require("../../assets/places/profile/view-frost.png"),
  bloom: require("../../assets/places/profile/view-bloom.png"),
  harvest: require("../../assets/places/profile/view-harvest.png"),
  hollow: require("../../assets/places/profile/view-hollow.png"),
};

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
  // The scene's name and its state on one line.
  const heading = (
    <View style={styles.nameRow}>
      <AppText variant="gearTitle" style={styles.name} accessibilityRole="header">{BACKDROP_NAMES[shown]}</AppText>
      {owned ? null : <Icon name="lock" size={15} color={placeThemes.camp.textSecondary} />}
      <AppText variant="noteValue" tone={state === "Equipped" ? "textSuccess" : state === "Preview" ? "textAccent" : "textSecondary"} testID="backdrop-state">{state}</AppText>
    </View>
  );
  if (!owned && unlock.kind !== "starter") {
    const path = unlock.kind === "path" ? unlock.path : null;
    const value = unlock.kind === "path" ? Math.min(progression.days[unlock.path], unlock.days) : progression.xp;
    const max = unlock.kind === "path" ? unlock.days : levelXp(unlock.level);
    const title = path ? PATH_NAMES[path] : "Level rewards";
    const detail = unlock.kind === "path" ? `${value} / ${unlock.days} days` : `${grouped(value)} / ${grouped(max)} XP  ·  Level ${unlock.level}`;
    const open = () => router.push(path ? `/goals/mastery/${path}` : "/profile/level-rewards");
    // 19: what unlocks it and how far along the player is, then the way there.
    return (
      <>
        {heading}
        <AppText variant="placeLine" tone="textSecondary" testID="backdrop-locked" style={styles.lockedNote}>
          {`Preview only. ${BACKDROP_NAMES[saved]} is still equipped.`}
        </AppText>
        <GearCard testID="backdrop-requirement" height={92} title={title} detail={detail} onPress={open}
          art={<PixelArt source={path ? SYMBOL_ICONS[path] : SYMBOL_ICONS.expedition} size={60} />}
          accessibilityLabel={`${title}, ${detail.replace("  ·  ", ", ")}, ${BACKDROP_NAMES[shown]}: ${unlockLabel(shown)}`}>
          <View style={styles.requirementTrack}><ProgressTrack height={8} value={value} max={max} label={`${title}: ${detail}`} /></View>
        </GearCard>
        <View style={styles.action}>
          <Button label={path ? "View mastery" : "View level rewards"} icon={path ? "award" : "map"} onPress={open} style={styles.actionButton} />
        </View>
      </>
    );
  }
  // 18: views of 110 × 64, three to a row; the shown one in a gold frame, locked ones with a lock.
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
              <View style={styles.thumb}>
                <Image source={VIEWS[id]} resizeMode="cover" style={[styles.image, pixelated]} accessibilityIgnoresInvertColors />
                <View style={[styles.frame, shownHere && styles.frameShown]} />
                {has ? null : <View style={styles.badge}><Icon name="lock" size={13} color={color.textPrimary} /></View>}
              </View>
              <AppText variant="noteExtra" align="center" tone={shownHere ? "textAccent" : "textPrimary"} numberOfLines={1} style={styles.label} chrome>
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
  // design/places profile 18: the name at 418, the views 460 and 568, their names 71 under them.
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 28 },
  name: { flex: 1 },
  // 19: the name at 424, the note 464, the requirement 510, the button 684.
  lockedNote: { marginTop: 12, marginBottom: 25 },
  requirementTrack: { marginTop: 7, marginRight: 20 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 19, marginTop: 14 },
  cell: { width: 110 },
  thumb: { width: 110, height: 64, borderRadius: 10, overflow: "hidden" },
  frame: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: 10, borderWidth: 1, borderColor: placeThemes.camp.separator },
  frameShown: { borderWidth: 3, borderColor: color.accent },
  image: { width: "100%", height: "100%" },
  badge: { position: "absolute", right: 4, top: 5, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.camp.background },
  label: { marginTop: 7, marginHorizontal: -3 },
  action: { marginTop: "auto", paddingTop: 16 },
  actionButton: { minHeight: 50 },
});
