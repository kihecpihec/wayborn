// C06 to C08 and D05: titles, frames, crests and emblems. Private: nothing here is shown to other players.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, BlockHead, FlatRow, color, haptics } from "../ui";
import { honorName } from "./model";
import { PATHS, ROMAN, type Path } from "./rules";
import { ProgressUnavailable } from "./states";

const split = (key: string) => key.split(":") as [Path, string];
const isPathHonor = (key: string) => PATHS.includes(split(key)[0]);
const titlesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && ["5", "200"].includes(split(k)[1]));
const framesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && Number(split(k)[1]) % 365 === 0);
const emblemsOf = (honors: string[]) => honors.filter((k) => (isPathHonor(k) && split(k)[1] === "1") || k.startsWith("trial:") || k.startsWith("patch:"));
/**
 * design/journeys P04 to P06: one entry per path, its highest (Veteran Loopkeeper replaces Loopkeeper, Loopkeeper II
 * replaces I), plus the chosen one if it is lower; the Triple compass first, then paths by days held.
 */
function listed(keys: string[], days: Record<Path, number>, chosen: string | null) {
  const best = new Map<string, string>();
  for (const key of keys) {
    if (!isPathHonor(key)) continue;
    const held = best.get(split(key)[0]);
    if (!held || Number(split(key)[1]) > Number(split(held)[1])) best.set(split(key)[0], key);
  }
  const kept = keys.filter((key) => !isPathHonor(key) || best.get(split(key)[0]) === key || key === chosen);
  const rank = (key: string) => (key.startsWith("trial:") ? -1e9 : isPathHonor(key) ? PATHS.indexOf(split(key)[0]) - (days[split(key)[0]] ?? 0) * 10 : 1e9);
  return kept.sort((a, b) => rank(a) - rank(b) || Number(split(b)[1]) - Number(split(a)[1]));
}
export const titleName = (key: string) => {
  const [path, days] = split(key);
  const name = path[0].toUpperCase() + path.slice(1);
  return days === "200" ? `Veteran ${name}` : name;
};
const frameTier = (key: string) => Math.round(Number(split(key)[1]) / 365);
export const frameName = (key: string) => `${titleName(`${split(key)[0]}:5`)} ${ROMAN[frameTier(key)] ?? frameTier(key)}`;
const honorIcon = (key: string) => (key.startsWith("trial:") ? SYMBOL_ICONS.triple_compass : key.startsWith("patch:") ? SYMBOL_ICONS.expedition : SYMBOL_ICONS[split(key)[0]]);

/** A crest or emblem's name in its own list (design/journeys P06): "Triple compass", "Loopkeeper". */
const emblemName = (key: string) =>
  key.startsWith("trial:") ? "Triple compass" : key.startsWith("patch:") ? honorName(key) : titleName(`${split(key)[0]}:5`);
const pixelated = { imageRendering: "pixelated" } as object;

/** The Honors section of the Collection (design/journeys 24): the saved look, its title, then titles, frames and crests. */
export function HonorsSection() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your honors" />;
  const { title, frame } = view.appearance;
  const emblems = emblemsOf(view.honors);
  return (
    <>
      <SceneShowcase look={economy.look} backdrop={economy.backdrop} still containerStyle={styles.scene} />
      {title ? (
        <AppText variant="honorTitle" tone="textAccent" align="center" style={styles.title} testID="honor-shown-title">{titleName(title)}</AppText>
      ) : null}
      <View style={title ? styles.rows : styles.rowsUntitled}>
        <ArtRow testID="honor-title" art={SYMBOL_ICONS[title ? split(title)[0] : "loopkeeper"]} title="Title"
          detail={title ? titleName(title) : "None"} height={72} onPress={() => router.push("/profile/honors/title")} />
        <ArtRow testID="honor-frame" art={FRAME_ART[frame ? split(frame)[0] : "loopkeeper"]} title="Frame"
          detail={frame ? frameName(frame) : "None"} height={72} onPress={() => router.push("/profile/honors/frame")} />
        <ArtRow testID="honor-crests" art={SYMBOL_ICONS.triple_compass} title="Crests and emblems"
          detail={emblems.length ? `${emblems.length} earned` : "None yet"} height={72} onPress={() => router.push("/profile/honors/crests")} />
      </View>
      <AppText variant="introNote" tone="textSecondary" align="center" style={styles.privacy}>Only you can see these honors.</AppText>
    </>
  );
}

/** Titles, frames, crests and emblems (design/journeys P04 to P06): the chosen one large, then the list. */
export function HonorsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const view = economy.progression;
  const [error, setError] = useState<string | null>(null);
  const field = kind === "frame" ? "frame" : kind === "crests" ? null : "title";
  const heading = field === "frame" ? "Frames" : field === "title" ? "Titles" : "Crests and emblems";
  const keys = view
    ? listed(field === "frame" ? framesOf(view.honors) : field === "title" ? titlesOf(view.honors) : emblemsOf(view.honors), view.days, field ? view.appearance[field] : null)
    : [];
  const choose = async (key: string | null) => {
    if (!field) return;
    setError(null);
    const result = await economy.saveAppearance({ [field]: key });
    if (result?.status === "ok") haptics.confirmed();
    else {
      haptics.failure();
      setError("Couldn’t save. Your profile hasn’t changed.");
    }
  };
  const artOf = (key: string) => (field === "frame" ? FRAME_ART[split(key)[0]] : honorIcon(key));
  const nameOf = (key: string) => (field === "title" ? titleName(key) : field === "frame" ? frameName(key) : emblemName(key));
  // The chosen title or frame; a crest list shows its first crest.
  const shown = view ? (field ? view.appearance[field] : keys[0] ?? null) : null;
  return (
    <PushedScreen title={heading} testID="honors-screen" onBack={() => router.back()}>
      {!view ? <ProgressUnavailable what="your honors" /> : (
        <>
          {shown ? (
            <View style={styles.hero} accessible accessibilityRole="image" accessibilityLabel={nameOf(shown)}>
              <Image source={artOf(shown)} resizeMode="contain" style={[styles.heroArt, pixelated]} accessibilityIgnoresInvertColors />
              <AppText variant="honorName" align="center" style={styles.heroName}>{nameOf(shown)}</AppText>
            </View>
          ) : null}
          <View style={shown ? styles.listHead : undefined}>
            <BlockHead title={field === "frame" ? "Choose a frame" : field === "title" ? "Choose a title" : "Earned"} />
          </View>
          {keys.length ? null : (
            <AppText variant="body" tone="textSecondary">
              {field === "frame" ? "A frame arrives at 365 days of a path." : field === "title" ? "A title arrives at 5 days of a path." : "Emblems arrive with your first day of a path."}
            </AppText>
          )}
          <View style={styles.list}>
            {field ? (
              <FlatRow ruled icon="hold" iconSize={24} iconColor={color.info} title="None" small height={61} chevron={false}
                onPress={() => void choose(null)} checked={view.appearance[field] === null}
                status={view.appearance[field] === null ? { label: "Selected", tone: "textSuccess" } : undefined} />
            ) : null}
            {keys.map((key) => (
              <ArtRow key={key} testID={`honor-${key}`} art={artOf(key)} title={nameOf(key)} height={61} chevron={false}
                checked={field ? view.appearance[field] === key : undefined}
                note={field && view.appearance[field] === key ? { label: "Selected", tone: "textSuccess" } : undefined}
                onPress={field ? () => void choose(key) : undefined} />
            ))}
          </View>
          {error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{error}</AppText> : null}
        </>
      )}
    </PushedScreen>
  );
}

// design/journeys 24 (screen y): the scene at 173, the title 407, rows 461 (72 tall), the privacy line 693.
// P04 to P06: the art at 152 (132 pt), its name 304, the list head 392 and rows from 431 (61 tall).
const styles = StyleSheet.create({
  scene: { marginTop: 6 },
  title: { marginTop: 5, lineHeight: 37 },
  rows: { marginTop: 7 },
  rowsUntitled: { marginTop: 9 },
  privacy: { marginTop: 6, lineHeight: 34 },
  hero: { alignItems: "center", marginTop: 35 },
  heroArt: { width: 132, height: 132 },
  heroName: { marginTop: 25, alignSelf: "stretch" },
  listHead: { marginTop: 35 },
  list: { marginTop: -2 },
});
