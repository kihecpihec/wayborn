// Honors (design/places profile 34, design/journeys P04 and P05): the shelf everyone sees at the camp, then the title, the
// frame and the way to arrange the shelf. The title and frame are the player's own choice: the frame stands around their small
// portrait in lists. The title has no place on screen yet.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { ShelfLabel } from "../places/Camp";
import { GearRow, PixelArt } from "../places/Gear";
import { pixelated } from "../places/Paper";
import { UnderScene, type PlaceBottom } from "../places/PlaceScreen";
import { FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, ArtRow, BlockHead, FlatRow, color, haptics } from "../ui";
import { titleName } from "./model";
import { PATHS, PATH_NAMES, ROMAN, type Path } from "./rules";
import { ProgressUnavailable } from "./states";

const split = (key: string) => key.split(":") as [Path, string];
const isPathHonor = (key: string) => PATHS.includes(split(key)[0]);
const titlesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && ["5", "200"].includes(split(k)[1]));
const framesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && Number(split(k)[1]) % 365 === 0);
/**
 * design/journeys P04 and P05: one entry per path, its highest (Veteran Loopkeeper replaces Loopkeeper, Loopkeeper II
 * replaces I), plus the chosen one if it is lower; paths by days held.
 */
function listed(keys: string[], days: Record<Path, number>, chosen: string | null) {
  const best = new Map<string, string>();
  for (const key of keys) {
    const held = best.get(split(key)[0]);
    if (!held || Number(split(key)[1]) > Number(split(held)[1])) best.set(split(key)[0], key);
  }
  const kept = keys.filter((key) => best.get(split(key)[0]) === key || key === chosen);
  const rank = (key: string) => PATHS.indexOf(split(key)[0]) - (days[split(key)[0]] ?? 0) * 10;
  return kept.sort((a, b) => rank(a) - rank(b) || Number(split(b)[1]) - Number(split(a)[1]));
}
const frameTier = (key: string) => Math.round(Number(split(key)[1]) / 365);
export const frameName = (key: string) => `${PATH_NAMES[split(key)[0]]} ${ROMAN[frameTier(key)] ?? frameTier(key)}`;

/** The Honors section of the Collection (34): the title you chose, then titles, frames and the shelf. */
export function HonorsSection({ bottom }: { bottom: PlaceBottom }) {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  if (!view) return <UnderScene from={344} headerEnd={144} bottom={bottom}><ProgressUnavailable what="your honors" /></UnderScene>;
  const { title, frame } = view.appearance;
  return (
    <UnderScene from={334} headerEnd={144} bottom={bottom}>
      <ShelfLabel shelf={economy.shelf} headerEnd={144} box={[8, 204, 374, 88]} />
      {title ? (
        <AppText variant="title" tone="textAccent" align="center" style={styles.title} testID="honor-shown-title">{titleName(title)}</AppText>
      ) : null}
      <View style={title ? styles.rows : undefined}>
        <GearRow testID="honor-title" art={<PixelArt source={SYMBOL_ICONS[title ? split(title)[0] : "loopkeeper"]} />} title="Title"
          detail={title ? titleName(title) ?? "None" : "None"} height={67} onPress={() => router.push("/profile/honors/title")} />
        <GearRow testID="honor-frame" art={<PixelArt source={FRAME_ART[frame ? split(frame)[0] : "loopkeeper"]} size={44} />} title="Frame"
          detail={frame ? frameName(frame) : "None"} height={67} onPress={() => router.push("/profile/honors/frame")} />
        <GearRow testID="honor-arrange" art={<PixelArt source={SYMBOL_ICONS.triple_compass} />} title="Your shelf" rule={false}
          detail="Pick what others see" height={67} onPress={() => router.push("/profile/shelf")} />
      </View>
    </UnderScene>
  );
}

/** Titles and frames (design/journeys P04 and P05): the chosen one large, then the list. */
export function HonorsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const view = economy.progression;
  const [error, setError] = useState<string | null>(null);
  const field = kind === "frame" ? "frame" : "title";
  const heading = field === "frame" ? "Frames" : "Titles";
  const keys = view
    ? listed(field === "frame" ? framesOf(view.honors) : titlesOf(view.honors), view.days, view.appearance[field])
    : [];
  const choose = async (key: string | null) => {
    setError(null);
    const result = await economy.saveAppearance({ [field]: key });
    if (result?.status === "ok") haptics.confirmed();
    else {
      haptics.failure();
      setError("Couldn’t save. Your profile hasn’t changed.");
    }
  };
  const artOf = (key: string) => (field === "frame" ? FRAME_ART[split(key)[0]] : SYMBOL_ICONS[split(key)[0]]);
  const nameOf = (key: string) => (field === "title" ? titleName(key) ?? key : frameName(key));
  const shown = view?.appearance[field] ?? null;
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
            <BlockHead title={field === "frame" ? "Choose a frame" : "Choose a title"} />
          </View>
          {keys.length ? null : (
            <AppText variant="body" tone="textSecondary">
              {field === "frame" ? "A frame arrives at 365 days of a path." : "A title arrives at 5 days of a path."}
            </AppText>
          )}
          <View style={styles.list}>
            <FlatRow ruled icon="hold" iconSize={24} iconColor={color.info} title="None" small height={61} chevron={false}
              onPress={() => void choose(null)} checked={view.appearance[field] === null}
              status={view.appearance[field] === null ? { label: "Selected", tone: "textSuccess" } : undefined} />
            {keys.map((key) => (
              <ArtRow key={key} testID={`honor-${key}`} art={artOf(key)} title={nameOf(key)} height={61} chevron={false}
                checked={view.appearance[field] === key}
                note={view.appearance[field] === key ? { label: "Selected", tone: "textSuccess" } : undefined}
                onPress={() => void choose(key)} />
            ))}
          </View>
          {error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{error}</AppText> : null}
        </>
      )}
    </PushedScreen>
  );
}

// design/places profile 34: the title at 334, rows of 67 from 380.
// P04 and P05: the art at 152 (132 pt), its name 304, the list head 392 and rows from 431 (61 tall).
const styles = StyleSheet.create({
  title: { lineHeight: 36 },
  rows: { marginTop: 8 },
  hero: { alignItems: "center", marginTop: 35 },
  heroArt: { width: 132, height: 132 },
  heroName: { marginTop: 25, alignSelf: "stretch" },
  listHead: { marginTop: 35 },
  list: { marginTop: -2 },
});
