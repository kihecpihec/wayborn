// Shared pieces of the Journeys profile screens (design/journeys page 00: 01, 53, M03, T01–T04,
// 36, J02): the equipped scene, the league badge pill, the guild pair row and the footer link.
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAccountId } from "../AccountContext";
import { Emblem } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { leagueRead } from "../scoreboard/LeaguePanel";
import { confirmedTier, type LeagueTier } from "../scoreboard/leagueTier";
import { SceneShowcase } from "../showcase/SceneShowcase";
import type { SceneShowcaseProps } from "../showcase/SceneShowcase";
import { AppText, Icon, LeagueBadge, color, haptics, type IconName } from "../ui";

/**
 * The player's own confirmed league tier, read on focus. Only the owner sees it; a
 * pending, unseated or unavailable read shows no badge (never a default Bronze).
 */
export function useOwnLeagueTier() {
  const account = useAccountId();
  const [tier, setTier] = useState<LeagueTier | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void leagueRead(account, false).then(
        (read) => live && setTier(confirmedTier(read)),
        () => live && setTier(null),
      );
      return () => {
        live = false;
      };
    }, [account]),
  );
  return tier;
}

/**
 * The 350 × 218.8 equipped scene. With a league pill the 21 × 26 wearer fits a 129.1 pt
 * box with the feet 47 pt up (01, T04); without one it fits a 142.2 pt box on the stage
 * (53, T02). An optional `children` overlay is the league pill.
 */
export function ProfileScene({
  look,
  backdrop,
  pet,
  raised,
  children,
}: Pick<SceneShowcaseProps, "look" | "backdrop" | "pet"> & { raised: boolean; children?: ReactNode }) {
  return (
    <View style={styles.scene} testID="profile-hero">
      <SceneShowcase look={look} backdrop={backdrop} pet={pet} cell={(raised ? 129.1 : 142.2) / 26} footInset={raised ? 46.95 : 28.45} />
      {children}
    </View>
  );
}

/** "Silver League" over the bottom edge of the scene. Only the owner's badge opens a race. */
export function LeaguePill({ tier, onPress }: { tier: LeagueTier; onPress?: () => void }) {
  return (
    <Pressable
      testID="profile-league"
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={`${tier.name} League`}
      accessibilityHint={onPress ? "Opens your league race" : undefined}
      onPress={() => {
        haptics.selection();
        onPress?.();
      }}
      style={({ pressed }) => [styles.league, { borderColor: tier.tone, paddingRight: onPress ? 6.5 : 5.5 }, pressed && styles.pressed]}
    >
      <LeagueBadge ladder="player" tier={tier.rank} size={48} label={false} />
      <AppText variant="leagueLabel" style={{ color: tier.tone }}>{`${tier.name} League`}</AppText>
      {onPress ? (
        <View style={styles.leagueChevron}>
          <Icon name="chevronRight" size={18} color={color.textSecondary} />
        </View>
      ) : null}
    </Pressable>
  );
}

export type GuildRef = { id?: string; name: string; emblem: string } | null | undefined;

const emblemIds: readonly string[] = ["heron", "northgate", "mossgate", "ember", "starfall", "riverbend"] satisfies EmblemId[];
/** The crest art fills 38 of a 45 pt box (01, M03, T04) and 46 of a 54 pt box (T01). */
function Crest({ guild, big }: { guild: GuildRef; big?: boolean }) {
  return guild && emblemIds.includes(guild.emblem) ? (
    <Emblem id={guild.emblem as EmblemId} width={big ? 46 : 38} />
  ) : (
    <Icon name="shieldOff" size={big ? 35 : 31} color={color.textSecondary} />
  );
}

/**
 * Guild on the left, a second fact on the right (01 Specialty, M03 Connection, T04 Owner),
 * 350 × 68 with a 1 × 43 rule at x 192.
 */
export function PairRow({
  guild,
  onGuild,
  right,
}: {
  guild: GuildRef;
  onGuild?: () => void;
  right: { icon: IconName; iconColor: string; label: string; value: string; onPress?: () => void; accessibilityLabel?: string; accessibilityHint?: string; testID?: string };
}) {
  return (
    <View style={styles.pair}>
      <Pressable
        testID="profile-guild"
        disabled={!onGuild}
        accessibilityRole={onGuild ? "button" : "text"}
        accessibilityLabel={guild ? `Guild: ${guild.name}` : "Guild: No guild"}
        accessibilityHint={onGuild ? (guild ? "Opens the guild" : "Opens Guild to find one") : undefined}
        onPress={() => {
          haptics.selection();
          onGuild?.();
        }}
        style={({ pressed }) => [styles.guild, pressed && styles.pressed]}
      >
        <View style={styles.crest}>
          <Crest guild={guild} />
        </View>
        <View style={styles.pairText}>
          <AppText variant="pairLabel" tone="textSecondary">Guild</AppText>
          <AppText variant="guildName" tone={guild ? "textPrimary" : "textSecondary"} numberOfLines={1} style={styles.shrink}>
            {guild ? guild.name : "No guild"}
          </AppText>
        </View>
        {guild && onGuild ? <Icon name="chevronRight" size={17} color={color.textSecondary} /> : null}
      </Pressable>
      <View style={styles.divider} />
      <Pressable
        testID={right.testID}
        disabled={!right.onPress}
        accessibilityRole={right.onPress ? "button" : "text"}
        accessibilityLabel={right.accessibilityLabel ?? `${right.label}: ${right.value}`}
        accessibilityHint={right.accessibilityHint}
        onPress={() => {
          haptics.selection();
          right.onPress?.();
        }}
        style={({ pressed }) => [styles.right, pressed && styles.pressed]}
      >
        <Icon name={right.icon} size={23} color={right.iconColor} />
        <View style={styles.pairText}>
          <AppText variant="pairLabel" tone="textSecondary">{right.label}</AppText>
          <AppText variant="specialtyName" numberOfLines={1}>{right.value}</AppText>
        </View>
      </Pressable>
    </View>
  );
}

/** T01, T02, J02: a visitor who is not a friend sees the guild alone, with a 54 pt crest. */
export function GuildRow({ guild, onGuild }: { guild: GuildRef; onGuild?: () => void }) {
  return (
    <Pressable
      testID="profile-guild"
      disabled={!onGuild}
      accessibilityRole={onGuild ? "button" : "text"}
      accessibilityLabel={guild ? `Guild: ${guild.name}` : "Guild: No guild"}
      accessibilityHint={onGuild ? "Opens the guild" : undefined}
      onPress={() => {
        haptics.selection();
        onGuild?.();
      }}
      style={({ pressed }) => [styles.guildRow, pressed && styles.pressed]}
    >
      <View style={[styles.bigCrest, !guild && styles.noCrest]}>
        <Crest guild={guild} big />
      </View>
      <View style={styles.pairText}>
        <AppText variant="pairLabel" tone="textSecondary">Guild</AppText>
        <AppText variant="guildName" tone={guild ? "textPrimary" : "textSecondary"} numberOfLines={1}>
          {guild ? guild.name : "No guild"}
        </AppText>
      </View>
      {guild && onGuild ? <Icon name="chevronRight" size={20} color={color.textSecondary} /> : null}
    </Pressable>
  );
}

/** "Back to map", "Back to search": Inter Bold 15 in a 44 pt row. */
export function FooterLink({ label, onPress, tone }: { label: string; onPress: () => void; tone: "textAccent" | "textSecondary" | "textPrimary" }) {
  return (
    <Pressable
      testID="profile-footer-link"
      accessibilityRole="button"
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      style={({ pressed }) => [styles.footer, pressed && styles.pressed]}
    >
      <AppText variant="rowTitle" tone={tone} align="center">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.65 },
  scene: { height: 218.75 },
  league: {
    position: "absolute",
    top: 177,
    alignSelf: "center",
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 3.5,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: color.background,
    gap: 5,
  },
  leagueChevron: { marginLeft: -4 },
  shrink: { flexShrink: 1 },
  // T02: the shield sits 3 pt left of the crest's centre.
  noCrest: { transform: [{ translateX: -3 }] },
  pair: { flexDirection: "row", alignItems: "center", height: 68 },
  guild: { width: 192, height: 68, flexDirection: "row", alignItems: "center", paddingRight: 15 },
  crest: { width: 45, height: 45, marginRight: 9, alignItems: "center", justifyContent: "center" },
  // Label and value centred 2 pt above the row, 24 pt apart (01, M03, T01).
  pairText: { flex: 1, gap: 5, transform: [{ translateY: -2 }] },
  divider: { width: 1, height: 43, backgroundColor: color.separator },
  right: { flex: 1, height: 68, flexDirection: "row", alignItems: "center", paddingLeft: 15, gap: 10 },
  guildRow: { flexDirection: "row", alignItems: "center", height: 68, paddingLeft: 2, paddingRight: 6, gap: 14 },
  bigCrest: { width: 54, height: 54, alignItems: "center", justifyContent: "center" },
  footer: { height: 44, alignItems: "center", justifyContent: "center" },
});
