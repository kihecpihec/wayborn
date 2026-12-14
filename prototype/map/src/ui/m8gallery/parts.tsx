// Development-only building blocks of the M8 design gallery: small compositions of the shipped design-system components.
// Nothing here is imported by production code.
import React, { type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { AppText, Card, Chip, Icon, color, radius, type IconName } from "../index";
import { Emblem } from "../../guild/parts";
import { Portrait } from "../../social/parts";
import { countdownText } from "../../competition/model";
import type { GuildStanding, PlayerStanding } from "../../competition/types";


export const pixel = { imageRendering: "pixelated" } as object;

export function Pill({ icon = "timer", label, tone = "gold" }: { icon?: IconName; label: string; tone?: "gold" | "glass" | "green" }) {
  return <Chip label={label} icon={icon} surface={tone} />;
}
export const Countdown = ({ ms, prefix = "Ends in" }: { ms: number; prefix?: string }) => <Pill label={`${prefix} ${countdownText(ms)} · UTC`} />;

export function Notice({ icon = "info", title, body, tone = "neutral", action }: { icon?: IconName; title: string; body?: string; tone?: "neutral" | "warn" | "good"; action?: ReactNode }) {
  const tint = tone === "warn" ? color.dangerTint : tone === "good" ? color.successTint : color.accentTint;
  return (
    <Card style={[styles.notice, { backgroundColor: tint }]}>
      <Icon name={icon} size={20} color={tone === "warn" ? color.danger : tone === "good" ? color.success : color.accent} />
      <View style={styles.flex}>
        <AppText variant="noticeTitle">{title}</AppText>
        {body ? <AppText variant="noticeBody" tone="textSecondary">{body}</AppText> : null}
        {action}
      </View>
    </Card>
  );
}

export function Section({ title, children, footnote }: { title: string; children: ReactNode; footnote?: string }) {
  return (
    <View style={styles.section}>
      <AppText variant="sectionLabel" tone="textSecondary">{title}</AppText>
      {children}
      {footnote ? <AppText variant="footnote" tone="textTertiary">{footnote}</AppText> : null}
    </View>
  );
}

export function Podium({ rows }: { rows: GuildStanding[] }) {
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);
  const height = (rank: number) => (rank === 1 ? 92 : rank === 2 ? 66 : 52);
  const edge = (rank: number) => (rank === 1 ? color.accent : rank === 2 ? "#c3d4ea" : "#d08a4e");
  return (
    <View style={styles.podium}>
      {order.map((r) => (
        <View key={r.guildId} style={styles.podiumCol} accessibilityLabel={`${r.rank}. ${r.name}, ${r.points} points`}>
          <Emblem id={r.emblem} width={r.rank === 1 ? 52 : 40} />
          <View style={[styles.podiumBlock, { height: height(r.rank), borderTopColor: edge(r.rank) }]}>
            <AppText variant="stat">{String(r.rank)}</AppText>
          </View>
          <AppText variant="rowLabel" tone={r.mine ? "textAccent" : "textPrimary"} numberOfLines={1}>{r.mine ? `${r.name} · you` : r.name}</AppText>
          <AppText variant="caption" tone="textSecondary">{r.points.toLocaleString("en-US")} pts</AppText>
        </View>
      ))}
    </View>
  );
}

export function GuildRankRow({ row }: { row: GuildStanding }) {
  return (
    <View style={styles.rank} accessibilityLabel={`${row.rank}. ${row.name}, ${row.points} points`}>
      <AppText variant="rowValue" tone="textSecondary" style={styles.rankNo}>{String(row.rank)}</AppText>
      <Emblem id={row.emblem} width={26} />
      <AppText variant="rowLabel" tone={row.mine ? "textAccent" : "textPrimary"} style={styles.flex} numberOfLines={1}>{row.mine ? `${row.name} · you` : row.name}</AppText>
      <AppText variant="rowValue" tone={row.mine ? "textAccent" : "textPrimary"}>{row.points.toLocaleString("en-US")} pts</AppText>
    </View>
  );
}

export function PlayerRankRow({ row }: { row: PlayerStanding }) {
  const via = { you: "You", friend: "Friend", guild: "Guild mate", public: "Public board" }[row.via];
  return (
    <View style={[styles.rank, row.mine && styles.mineRow]} accessibilityLabel={`${row.rank}. ${row.name}, ${row.points} points`}>
      <AppText variant="rowValue" tone="textSecondary" style={styles.rankNo}>{String(row.rank)}</AppText>
      <Portrait look={row.look} size={36} />
      <View style={styles.flex}>
        <AppText variant="rowLabel" tone={row.mine ? "textAccent" : "textPrimary"} numberOfLines={1}>{row.name}</AppText>
        <AppText variant="caption" tone="textSecondary">{via} · {row.cells} cells</AppText>
      </View>
      <AppText variant="rowValue">{row.points} pts</AppText>
    </View>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="stat">{value}</AppText>
      <AppText variant="caption" tone="textSecondary">{label}</AppText>
    </View>
  );
}

export function Row({ icon, title, detail, trailing, onPress }: { icon?: IconName; title: string; detail?: string; trailing?: ReactNode; onPress?: () => void }) {
  const body = (
    <View style={styles.listRow}>
      {icon ? <Icon name={icon} size={20} color={color.accent} /> : null}
      <View style={styles.flex}>
        <AppText variant="rowLabel">{title}</AppText>
        {detail ? <AppText variant="caption" tone="textSecondary">{detail}</AppText> : null}
      </View>
      {trailing}
      {onPress ? <Icon name="chevronRight" size={16} color={color.textTertiary} /> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button">{body}</Pressable> : body;
}

export const Coins = ({ amount }: { amount: number }) => (
  <View style={styles.coins}>
    <AppText variant="coinSmall" tone="textAccent">+{amount}</AppText>
    <Icon name="sparkles" size={14} color={color.accent} />
  </View>
);

export const Sprite = ({ source, width, height }: { source: number; width: number; height: number }) => (
  <Image source={source} resizeMode="stretch" style={[{ width, height }, pixel]} />
);

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  notice: { flexDirection: "row", gap: 12, padding: 14, alignItems: "flex-start" },
  section: { gap: 8 },
  podium: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 10, paddingTop: 8 },
  podiumCol: { flex: 1, alignItems: "center", gap: 4 },
  podiumBlock: { width: "100%", borderTopWidth: 6, backgroundColor: color.surfaceCard, alignItems: "center", justifyContent: "center", borderRadius: 2 },
  rank: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 14 },
  rankNo: { width: 18 },
  mineRow: { backgroundColor: color.accentTint, borderRadius: radius.card },
  stat: { flex: 1, gap: 2 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  coins: { flexDirection: "row", alignItems: "center", gap: 4 },
});
