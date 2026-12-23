// Honors (design/places profile 22, design/journeys P04 to P06): the shelf everyone sees at the camp, then the title, frame,
// crests and emblems. The title and frame are the player's own choice and only they see them.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { ShelfLabel, honorArt } from "../places/Camp";
import { GearRow, PixelArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { UnderScene, useSceneScale, type PlaceArt, type PlaceBottom } from "../places/PlaceScreen";
import { FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, BlockHead, FlatRow, color, haptics, places } from "../ui";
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

/** The shelf of the Honors section: the same four honors as at the camp. */
export const honorsScene = (shelf: readonly string[]): PlaceArt => ({
  source: require("../../assets/places/profile/honors-shelf.png"), above: places.shelfTop, width: 392, height: 328, anchor: 144, scrolls: true,
  children: () => <Shelf shelf={shelf} />,
});
function Shelf({ shelf }: { shelf: readonly string[] }) {
  const scale = useSceneScale();
  return shelf.slice(0, 4).map((key, i) => (
    <Image key={key} source={honorArt(key)} resizeMode="stretch" accessibilityIgnoresInvertColors
      style={[{ position: "absolute", left: (29 + i * 92) * scale, top: 212 * scale, width: 60 * scale, height: 60 * scale }, pixelated]} />
  ));
}

/** The Honors section of the Collection (22): the title you chose, then titles, frames and crests. */
export function HonorsSection({ bottom }: { bottom: PlaceBottom }) {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  if (!view) return <UnderScene from={344} headerEnd={144} bottom={bottom}><ProgressUnavailable what="your honors" /></UnderScene>;
  const { title, frame } = view.appearance;
  const emblems = emblemsOf(view.honors);
  return (
    <UnderScene from={334} headerEnd={144} bottom={bottom}>
      <ShelfLabel shelf={economy.shelf} headerEnd={144} box={[8, 204, 374, 88]} />
      {title ? (
        <AppText variant="title" tone="textAccent" align="center" style={styles.title} testID="honor-shown-title">{titleName(title)}</AppText>
      ) : null}
      <View style={title ? styles.rows : undefined}>
        <GearRow testID="honor-title" art={<PixelArt source={SYMBOL_ICONS[title ? split(title)[0] : "loopkeeper"]} />} title="Title"
          detail={title ? titleName(title) : "None"} height={67} onPress={() => router.push("/profile/honors/title")} />
        <GearRow testID="honor-frame" art={<PixelArt source={FRAME_ART[frame ? split(frame)[0] : "loopkeeper"]} size={44} />} title="Frame"
          detail={frame ? frameName(frame) : "None"} height={67} onPress={() => router.push("/profile/honors/frame")} />
        <GearRow testID="honor-crests" art={<PixelArt source={SYMBOL_ICONS.triple_compass} />} title="Crests and emblems" rule={false}
          detail={emblems.length ? `${emblems.length} earned` : "None yet"} height={67} onPress={() => router.push("/profile/honors/crests")} />
      </View>
    </UnderScene>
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
    <PushedScreen place="camp" title={heading} testID="honors-screen" onBack={() => (router.canGoBack() ? router.back() : router.replace("/profile"))}>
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

// design/places profile 22: the title at 334, rows of 67 from 380.
// P04 to P06: the art at 152 (132 pt), its name 304, the list head 392 and rows from 431 (61 tall).
const styles = StyleSheet.create({
  title: { lineHeight: 36 },
  rows: { marginTop: 8 },
  hero: { alignItems: "center", marginTop: 35 },
  heroArt: { width: 132, height: 132 },
  heroName: { marginTop: 25, alignSelf: "stretch" },
  listHead: { marginTop: 35 },
  list: { marginTop: -2 },
});
