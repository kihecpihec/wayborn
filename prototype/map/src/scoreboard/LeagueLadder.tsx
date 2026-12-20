// Player and guild league ladders (design/journeys F15 and S24). Each ladder shows its
// own confirmed tier only; a missing tier marks no row and shows no badge.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AppText as T, FlatRow, Icon, LeagueBadge, Segmented, color, journeys } from "../ui";
import type { League } from "./LeaguePanel";
import { confirmedTier, ladderMark, ladderTiers, type LadderMark, type LeagueLadder as Ladder } from "./leagueTier";

const MARK: Record<LadderMark, { label: string; icon: "moveUp" | "check" | "moveDown"; tone: string }> = {
  up: { label: "Move up", icon: "moveUp", tone: color.success },
  current: { label: "Current", icon: "check", tone: color.textSecondary },
  down: { label: "Move down", icon: "moveDown", tone: color.danger },
};

export function LeagueLadder({
  player,
  guild,
  initial,
}: {
  player: League | null | undefined;
  guild: League | null | undefined;
  initial: Ladder;
}) {
  const router = useRouter();
  const [ladder, setLadder] = useState<Ladder>(initial);
  const data = ladder === "guild" ? guild : player;
  const current = confirmedTier(data);
  const name = data?.status === "ok" ? data.rows?.find((r) => r.mine)?.name : data?.status === "released" ? data.name : null;
  const live = data?.status === "ok";
  const section = ladder === "guild" ? "guilds" : "league";
  return (
    <View>
      <View style={styles.switch}>
        <Segmented
          label="League ladder"
          options={[
            { value: "player", label: "Player" },
            { value: "guild", label: "Guild" },
          ]}
          value={ladder}
          onChange={setLadder}
        />
      </View>
      {current && (
        <Pressable
          testID="league-ladder-current"
          accessibilityRole="button"
          accessibilityLabel={[name, current.name, live ? `Round ${data!.round} of ${data!.rounds}` : null].filter(Boolean).join(", ")}
          accessibilityHint="Opens this league race"
          onPress={() => (router.canGoBack() ? router.back() : router.replace({ pathname: "/frontier", params: { section } }))}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}
        >
          <Image
            source={BACKDROP_STILLS[ladder === "guild" ? "harvest" : "frost"]}
            resizeMode="cover"
            style={[StyleSheet.absoluteFill, styles.cardArt, { imageRendering: "pixelated" } as object]}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.cardFade} />
          <View style={styles.cardShade} />
          <View style={styles.cardBadge}>
            <LeagueBadge ladder={ladder} tier={current.rank} size={112} label={false} />
          </View>
          <View style={styles.cardText}>
            {name ? <T variant="cardTitle" numberOfLines={1} style={styles.cardName}>{name}</T> : <View style={styles.cardName} />}
            <T variant="ladderTierName" numberOfLines={1} style={[styles.cardTier, { color: current.tone }]}>{current.name}</T>
            {live && (
              <>
                <T variant="ladderRound">Round {data!.round} of {data!.rounds}</T>
                <View style={styles.rounds}>
                  {Array.from({ length: data!.rounds }, (_, i) => (
                    <View key={i} style={[styles.round, { backgroundColor: i < data!.round ? current.tone : "#526381" }]} />
                  ))}
                </View>
              </>
            )}
          </View>
        </Pressable>
      )}
      <View accessibilityRole="list" style={current ? styles.tiers : styles.tiersAlone}>
        {ladderTiers().map((t, i, all) => {
          const mark = ladderMark(t, current);
          const m = mark && MARK[mark];
          const isCurrent = mark === "current";
          const ruled = !isCurrent && i < all.length - 1 && ladderMark(all[i + 1], current) !== "current";
          return (
            <View
              key={t.id}
              testID={"league-tier-" + t.id}
              accessible
              accessibilityLabel={[t.name, m?.label].filter(Boolean).join(", ")}
              style={styles.tier}
            >
              {isCurrent && <View style={styles.tierCurrent}><View style={[styles.tierBar, { backgroundColor: t.tone }]} /></View>}
              <View style={styles.tierBadge}><LeagueBadge ladder={ladder} tier={t.rank} size={64} label={false} /></View>
              <T variant="ladderTier" style={[styles.tierName, isCurrent && { color: t.tone }]}>{t.name}</T>
              {m && (
                <View style={styles.mark}>
                  <Icon name={m.icon} size={18} color={isCurrent ? t.tone : m.tone} />
                  <T variant="ladderMark" style={{ color: isCurrent ? t.tone : m.tone }}>{m.label}</T>
                </View>
              )}
              {ruled ? <View style={styles.tierRule} /> : null}
            </View>
          );
        })}
      </View>
      {!current && (
        <T tone="textSecondary" style={styles.none}>
          {ladder === "guild"
            ? "Your guild has no rank this round."
            : "You have no rank this round. Join the league to be placed with players of your rank."}
        </T>
      )}
      <View style={styles.help}>
        <FlatRow
          ruled
          height={57}
          title={ladder === "guild" ? "How guilds move up" : "How players move up"}
          icon="help"
          onPress={() => router.push({ pathname: "/frontier", params: { page: "rules", section } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // F15/S24: the switch at 109, the card at 169 (354 × 128), the ladder from 306 in rows of 62, help at 751.
  switch: { marginTop: -4, marginHorizontal: -2 },
  card: { marginTop: 16, height: 128, marginHorizontal: -2, borderRadius: 18, overflow: "hidden", backgroundColor: journeys.surface },
  cardArt: { width: "100%", height: "100%" },
  cardFade: { ...StyleSheet.absoluteFill, backgroundImage: `linear-gradient(180deg, ${journeys.background}2b, ${journeys.background}eb)` } as object,
  cardShade: { ...StyleSheet.absoluteFill, backgroundColor: journeys.background, opacity: 0.24 },
  cardBadge: { position: "absolute", left: 9, top: 8 },
  cardText: { position: "absolute", left: 134, right: 13, top: 14 },
  cardName: { height: 24, lineHeight: 24, marginLeft: 1 },
  cardTier: { marginTop: -2, height: 41 },
  rounds: { flexDirection: "row", gap: 4, marginTop: 7, marginLeft: 1 },
  round: { width: 21, height: 5, borderRadius: 3 },
  tiers: { marginTop: 9 },
  tiersAlone: { marginTop: 12 },
  tier: { height: 62, flexDirection: "row", alignItems: "center" },
  tierCurrent: { position: "absolute", left: -2, right: -2, top: 2, height: 60, borderRadius: 15, backgroundColor: journeys.surface },
  tierBar: { position: "absolute", left: 1, top: 12, width: 4, height: 36, borderRadius: 2 },
  tierBadge: { marginLeft: 6, width: 64, height: 64, marginTop: -1 },
  tierName: { marginLeft: 11, marginTop: 2, width: 140 },
  tierRule: { position: "absolute", left: 80, right: 4, bottom: 0, height: 1, backgroundColor: journeys.rule },
  mark: { position: "absolute", left: 221, flexDirection: "row", alignItems: "center", gap: 8 },
  none: { marginTop: 12 },
  help: { marginTop: 10 },
});
