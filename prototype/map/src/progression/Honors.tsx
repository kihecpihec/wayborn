// C06 to C08 and D05: titles, frames, crests and emblems. Private: nothing here is shown to other players.
import { useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { faceSprite } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { FRAME_ART, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Capsule, FlatRow, Icon, color, haptics } from "../ui";
import { honorName } from "./model";
import { PATHS, ROMAN, type Path } from "./rules";
import { ProgressUnavailable } from "./states";

const split = (key: string) => key.split(":") as [Path, string];
const isPathHonor = (key: string) => PATHS.includes(split(key)[0]);
const titlesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && ["5", "200"].includes(split(k)[1]));
const framesOf = (honors: string[]) => honors.filter((k) => isPathHonor(k) && Number(split(k)[1]) % 365 === 0);
const emblemsOf = (honors: string[]) => honors.filter((k) => (isPathHonor(k) && split(k)[1] === "1") || k.startsWith("trial:") || k.startsWith("patch:"));
export const titleName = (key: string) => {
  const [path, days] = split(key);
  const name = path[0].toUpperCase() + path.slice(1);
  return days === "200" ? `Veteran ${name}` : name;
};
const frameTier = (key: string) => Math.round(Number(split(key)[1]) / 365);
export const frameName = (key: string) => `${titleName(`${split(key)[0]}:5`)} ${ROMAN[frameTier(key)] ?? frameTier(key)}`;
const honorIcon = (key: string) => (key.startsWith("trial:") ? SYMBOL_ICONS.triple_compass : key.startsWith("patch:") ? SYMBOL_ICONS.expedition : SYMBOL_ICONS[split(key)[0]]);

const art = (source: ImageSourcePropType) => <Image source={source} resizeMode="contain" style={styles.rowArt} accessibilityIgnoresInvertColors />;

export function HonorsSection() {
  const router = useRouter();
  const economy = useEconomy();
  const view = economy.progression;
  if (!view) return <ProgressUnavailable what="your honors" />;
  const { title, frame } = view.appearance;
  const emblems = emblemsOf(view.honors);
  return (
    <>
      <SceneShowcase look={economy.look} backdrop={economy.backdrop} wearer={false} still containerStyle={styles.scene}>
        <View style={styles.portrait} accessible accessibilityRole="image" accessibilityLabel={frame ? `Your portrait in the ${frameName(frame)} frame` : "Your portrait"}>
          <Image source={faceSprite(economy.look)} resizeMode="contain" style={styles.face} accessibilityIgnoresInvertColors />
          {frame ? <Image source={FRAME_ART[split(frame)[0]]} resizeMode="contain" style={styles.frame} accessibilityIgnoresInvertColors /> : null}
        </View>
        {title ? <Capsule tone="accent" label={titleName(title)} style={styles.titleChip} /> : null}
      </SceneShowcase>
      <View style={styles.rows}>
        <FlatRow testID="honor-title" leading={art(SYMBOL_ICONS[title ? split(title)[0] : "loopkeeper"])} title="Title"
          detail={title ? titleName(title) : "None"} height={82} onPress={() => router.push("/profile/honors/title")} />
        <FlatRow testID="honor-frame" leading={art(FRAME_ART[frame ? split(frame)[0] : "loopkeeper"])} title="Frame"
          detail={frame ? frameName(frame) : "None"} height={82} onPress={() => router.push("/profile/honors/frame")} />
        <FlatRow testID="honor-crests" leading={art(SYMBOL_ICONS.triple_compass)} title="Crests and emblems"
          detail={emblems.length ? `${emblems.length} earned` : "None yet"} height={82} onPress={() => router.push("/profile/honors/crests")} />
      </View>
      <View style={styles.privacy}>
        <Icon name="lock" size={18} color={color.textSecondary} />
        <AppText variant="rowDetail" tone="textSecondary">Only you can see these honors.</AppText>
      </View>
    </>
  );
}

export function HonorsScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const view = economy.progression;
  const [error, setError] = useState<string | null>(null);
  const field = kind === "frame" ? "frame" : kind === "crests" ? null : "title";
  const heading = field === "frame" ? "Frames" : field === "title" ? "Titles" : "Crests and emblems";
  const keys = view ? (field === "frame" ? framesOf(view.honors) : field === "title" ? titlesOf(view.honors) : emblemsOf(view.honors)) : [];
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
  return (
    <PushedScreen title={heading} testID="honors-screen" onBack={() => router.back()}>
      {!view ? <ProgressUnavailable what="your honors" /> : (
        <>
          {keys.length ? null : (
            <AppText variant="body" tone="textSecondary">
              {field === "frame" ? "A frame arrives at 365 days of a path." : field === "title" ? "A title arrives at 5 days of a path." : "Emblems arrive with your first day of a path."}
            </AppText>
          )}
          <View>
            {field ? (
              <FlatRow title="None" onPress={() => void choose(null)} chevron={false}
                value={view.appearance[field] === null ? "Selected" : undefined} valueTone="textSuccess" />
            ) : null}
            {keys.map((key) => (
              <FlatRow key={key} testID={`honor-${key}`}
                leading={art(field === "frame" ? FRAME_ART[split(key)[0]] : honorIcon(key))}
                title={field === "title" ? titleName(key) : field === "frame" ? frameName(key) : honorName(key)}
                detail={field === "frame" ? `${split(key)[1]} days` : undefined}
                value={field && view.appearance[field] === key ? "Selected" : undefined} valueTone="textSuccess"
                chevron={false} height={64} onPress={field ? () => void choose(key) : undefined} />
            ))}
          </View>
          {error ? <AppText accessibilityRole="alert" tone="textDanger" align="center">{error}</AppText> : null}
        </>
      )}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  portrait: { position: "absolute", left: 0, right: 0, top: 11, alignItems: "center", justifyContent: "center", height: 142 },
  face: { width: 104, height: 104, borderRadius: 52 },
  frame: { position: "absolute", width: 142, height: 142 },
  titleChip: { position: "absolute", bottom: 19, alignSelf: "center", paddingHorizontal: 38 },
  rowArt: { width: 50, height: 50, marginHorizontal: -3 },
  scene: { marginTop: 12 },
  rows: { marginTop: 4 },
  privacy: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 20 },
});
