// Shared pieces of the guild screens: the pixel emblems (six originals, nearest-neighbour), the out-of-reach note and the
// report picker.
import { useState } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { ActionSheet, AppText, TextAction } from "../ui";
import { REPORT_REASONS } from "../social/parts";
import type { EmblemId } from "./types";

const emblems: Record<EmblemId, ImageSourcePropType> = {
  heron: require("../../assets/guilds/emblem-heron.png"),
  northgate: require("../../assets/guilds/emblem-northgate.png"),
  mossgate: require("../../assets/guilds/emblem-mossgate.png"),
  ember: require("../../assets/guilds/emblem-ember.png"),
  starfall: require("../../assets/guilds/emblem-starfall.png"),
  riverbend: require("../../assets/guilds/emblem-riverbend.png"),
};
/** An emblem this version of the app can draw. */
export const isEmblem = (id: string): id is EmblemId => id in emblems;
const pixel = { imageRendering: "pixelated" } as object;

/** The 16 x 19 pixel shield at a whole-number scale. */
export function Emblem({ id, width = 64, label }: { id: EmblemId; width?: number; label?: string }) {
  return (
    <Image
      source={emblems[id]}
      resizeMode="stretch"
      accessibilityLabel={label}
      accessible={!!label}
      style={[{ width, height: (width * 19) / 16 }, pixel]}
    />
  );
}

/** Guild news that could not be read again: what is shown is the last answer. */
export function StaleNote({ retry }: { retry: () => void }) {
  return (
    <View style={styles.stale} testID="guild-stale">
      <AppText variant="adventureWhen" tone="textSecondary" accessibilityLiveRegion="polite" style={styles.staleText}>Can’t reach Wayborn.</AppText>
      <TextAction label="Try again" onPress={retry} />
    </View>
  );
}

/** Report a guild (Guild options 03, 16): the four M6 reasons in the shared action sheet. */
export function useGuildReport(send: (reason: string) => Promise<boolean>) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const pick = async (reason: string) => {
    setMessage((await send(reason)) ? "Thanks. Your report was sent for review." : "Can't send the report right now. Try again later.");
  };
  const picker = (
    <ActionSheet
      title="Report this guild"
      open={open}
      onClose={() => setOpen(false)}
      testID="guild-report-sheet"
      actions={REPORT_REASONS.map((item) => ({ label: item.label, onPress: () => void pick(item.reason) }))}
    />
  );
  return { start: () => setOpen(true), picker, message };
}

const styles = StyleSheet.create({
  stale: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12 },
  staleText: { flex: 1 },
});
