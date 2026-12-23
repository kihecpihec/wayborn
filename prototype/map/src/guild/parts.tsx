// Shared pieces of the guild screens: the pixel emblems (six originals, nearest-neighbour), guild rows (GLD-01), roster rows
// (GLD-07) and the report picker. Players are drawn with the shared portrait of the social screens.
import { useState, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { ActionSheet, AppText, Chip, FlatRow, Fill, color, palette, radius } from "../ui";
import { Portrait, REPORT_REASONS } from "../social/parts";
import { formatArea } from "../progressDisplay";
import { roleLabel } from "./model";
import type { DiscoverHit, EmblemId, GuildRole, GuildSummary, RosterEntry } from "./types";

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

const specLabel = { walker: "Walker", runner: "Runner", cyclist: "Cyclist" } as const;

export const RoleChip = ({ role }: { role: GuildRole }) => (
  <Chip label={roleLabel[role]} icon={role === "member" ? "person" : role === "officer" ? "shield" : "star"} surface={role === "leader" ? "gold" : "glass"} />
);

/** A guild in Discover (design/simplicity 08): emblem, name, members and held area. */
export function GuildRow({ guild, requested, onPress }: { guild: GuildSummary | DiscoverHit; requested?: boolean; onPress: () => void }) {
  const size = `${guild.members} ${guild.members === 1 ? "member" : "members"}`;
  return (
    <FlatRow
      testID={`guild-row-${guild.name}`}
      leading={<View style={styles.rowEmblem}><Emblem id={guild.emblem} width={50} /></View>}
      title={guild.name}
      detail={`${size}  ·  ${formatArea(guild.areaM2)}`}
      value={requested ? "Request sent" : undefined}
      accessibilityLabel={`${guild.name}, ${guild.members} members, ${formatArea(guild.areaM2)}${requested ? ", request sent" : ""}`}
      height={83}
      onPress={onPress}
    />
  );
}

/** A member (GLD-07): portrait, name, role and badge, and the held area with a bar. The viewer's own row is gold-edged. */
export function RosterRow({ entry, share, trailing }: { entry: RosterEntry; share: number; trailing?: ReactNode }) {
  return (
    <View style={[styles.member, entry.you && styles.you]} testID={`member-${entry.name}`}>
      <Portrait look={entry.look ?? {}} size={48} />
      <View style={styles.rowText}>
        <AppText variant="cardTitle" numberOfLines={1}>{entry.you ? `${entry.name} · you` : entry.name}</AppText>
        <View style={styles.mix}>
          <AppText variant="captionStrong" tone={entry.role === "leader" ? "textAccent" : "textSecondary"}>{roleLabel[entry.role]}</AppText>
          {entry.blocked ? <AppText variant="caption" tone="textSecondary">· Blocked</AppText> : null}
          <AppText variant="caption" tone="textSecondary">{`· ${specLabel[entry.specialization]}`}</AppText>
        </View>
      </View>
      <View style={styles.amount} accessible accessibilityLabel={`Contribution ${formatArea(entry.areaM2)}`}>
        <AppText variant="rowLabel" tone={entry.you ? "textAccent" : "textPrimary"}>{formatArea(entry.areaM2)}</AppText>
        <View style={styles.bar}>
          <Fill share={Math.max(entry.areaM2 > 0 ? 0.06 : 0, share)} style={[styles.fill, entry.you && styles.fillYou]} />
        </View>
      </View>
      {trailing}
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
  rowText: { flex: 1, gap: 2 },
  rowEmblem: { marginHorizontal: -3 },
  mix: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 2 },
  member: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 10, borderRadius: radius.card, borderWidth: 1, borderColor: "transparent" },
  you: { borderColor: color.accent, backgroundColor: color.surfaceRaised },
  amount: { width: 76, gap: 6, alignItems: "flex-end" },
  bar: { width: "100%", height: 6, borderRadius: 3, backgroundColor: color.surfaceRaised, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: palette.territoryGuild },
  fillYou: { backgroundColor: color.accent },
});
