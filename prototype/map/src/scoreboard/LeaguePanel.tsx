import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { accountRpc } from "../auth/accountRpc";
import { useAccountId } from "../AccountContext";
import { SeasonHero, points, type Entry } from "../competition/pieces";
import { largeSprite } from "../avatar/sprites";
import { normalizeAvatar } from "../avatar/appearance";
import { Emblem } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { AppText as T, Button, FlatRow, Icon, LandscapeHero, LeagueBadge, color, journeys, type IconName } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { leagueTier, leagueTitle, movement, outlook, type Movement } from "./leagueTier";
import { compactLeft, ordinal } from "./model";
import { PinnedPlace, StandingRow, StandingsLink } from "./StandingsPieces";

type Peer = Omit<Entry, "score" | "name"> & { name: string | null; points: number | null; toTier: number | null };
export type League = {
  status: "ok" | "disabled" | "pending" | "unseated" | "no_guild" | "released";
  round: number;
  rounds: number;
  endsAt: number;
  serverNow: number;
  phase: string;
  enabled: boolean;
  revision: number;
  tier: number;
  rows?: Peer[];
  name?: string;
  place?: number;
  points?: number;
  nextTier?: number;
  settledTier?: number;
  contribution?: { points: number; renewals: number; counted: boolean };
};
export function leagueRead(account: string, guild: boolean) {
  return accountRpc<League>(account, "league_view", { p_guild: guild });
}

export function LeaguePanel({ data, guild, reload }: { data: League; guild: boolean; reload: () => void }) {
  const router = useRouter();
  const account = useAccountId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const mine = data.rows?.find((p) => p.mine);
  const ahead = data.rows?.find((p) => p.rank && p.rank === (mine?.rank ?? 0) - 1);
  const tier = leagueTier(data.tier);
  const ladder = guild ? "guild" : "player";
  const total = data.contribution?.points ?? 0;
  const round = `Round ${data.round} of ${data.rounds}`;
  const section = guild ? "guilds" : "league";
  const enroll = async () => {
    setBusy(true);
    const result = await accountRpc<{ status: string }>(account, "league_enroll", {
      p_enabled: !data.enabled,
      p_revision: data.revision,
    });
    setBusy(false);
    if (result?.status === "ok") reload();
    else setFailed(true);
  };
  const rulesLink = (
    <FlatRow ruled height={56} title="Rules and rewards" icon="gift"
      onPress={() => router.push({ pathname: "/frontier", params: { page: "rules", section } })} />
  );
  const historyLink = (
    <FlatRow ruled height={56} title="Season history" icon="history" onPress={() => router.push({ pathname: "/frontier", params: { page: "history" } })} />
  );
  const links = <View>{rulesLink}{historyLink}</View>;
  if (data.status === "pending")
    return (
      <>
        <T variant="subheading">Results in review</T>
        <T>Standings will appear after review and grouping.</T>
        <Button label="Refresh" onPress={reload} />
      </>
    );
  // design/journeys S26: three crests in the harvest landscape, the invitation and the way to a guild.
  if (data.status === "no_guild")
    return (
      <View testID="league-no-guild">
        <LandscapeHero source={BACKDROP_STILLS.harvest} height={258} fadeTop={98} fadeBottom={129} style={styles.wideScene}>
          <Crest id="northgate" box={72} style={{ left: 82, top: 107 }} />
          <Crest id="mossgate" box={72} style={{ left: 236, top: 107 }} />
          <Crest id="heron" box={98} style={{ left: 146, top: 72 }} />
        </LandscapeHero>
        <T variant="stateWordmark" align="center" accessibilityRole="header" style={styles.noGuildTitle}>Race as a guild</T>
        <View style={styles.noGuildLine}>
          <T variant="explanation" tone="textSecondary" align="center">Join a guild to compete together. Your guild rank is separate from your player rank.</T>
        </View>
        <View style={[styles.rule, styles.noGuildRule]} />
        <View style={styles.noGuildBody}>
          <T variant="explanation" tone="textSecondary">Each territory counts once per guild per round. Your top 15 contributors set the guild score.</T>
        </View>
        <Button variant="mint" label="Find a guild" onPress={() => router.navigate("/guild")} style={styles.findGuild} />
        <View style={styles.noGuildLinks}>{rulesLink}</View>
      </View>
    );
  // design/journeys F14: the round has started without a seat for the viewer.
  if (data.status === "unseated")
    return (
      <>
        <SeasonHero style={styles.unseatedScene} />
        <T variant="authTitle" align="center" style={styles.unseatedTitle}>
          {guild ? "No guild seat this round" : data.enabled ? "Player league" : "Join the next round"}
        </T>
        <T variant="explanation" tone="textSecondary" align="center" style={styles.unseatedBody}>
          {guild
            ? "The roster was locked at the start of this round."
            : data.enabled
              ? "You’re enrolled for the next round."
              : "Compete with players in your rank. Your league is separate from your guild’s."}
        </T>
        {!guild && (
          <View style={styles.unseatedAction}>
            <Button
              label={data.enabled ? "Leave after this round" : "Join next round"}
              icon="flag"
              variant={data.enabled ? "secondary" : "primary"}
              disabled={busy}
              onPress={enroll}
            />
            {failed && <Button variant="secondary" label="Refresh league" onPress={reload} />}
          </View>
        )}
        <View style={styles.unseatedLinks}>{links}</View>
      </>
    );
  // design/journeys S25: the settled league's badge in the landscape, the result and, after the last round, next season.
  if (data.status === "released") {
    const settled = leagueTier(data.settledTier);
    const next = data.round === data.rounds ? leagueTier(data.nextTier) : null;
    const who = guild ? (data.name ?? "Your guild") : "You";
    const change = settled && tier ? (settled.rank > tier.rank ? `Promoted to ${settled.name}` : settled.rank < tier.rank ? `Moved down to ${settled.name}` : `Stayed in ${settled.name}`) : null;
    return (
      <View testID="league-released">
        <LandscapeHero source={BACKDROP_STILLS[guild ? "harvest" : "frost"]} height={262} fadeTop={99.6} fadeBottom={131} style={styles.wideScene}>
          {settled ? (
            <View style={styles.settledBadge}>
              <LeagueBadge ladder={ladder} tier={data.settledTier} size={192} label={false} />
            </View>
          ) : null}
        </LandscapeHero>
        <T variant="sectionLabel" tone="textAccent" align="center" style={styles.releasedKicker}>
          {[round, data.round === data.rounds ? "Final" : "Results"].join("   /   ")}
        </T>
        <T variant="resultWordmark" align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={styles.releasedTitle}>
          {data.place ? `${who} finished ${ordinal(data.place)}` : `${who} ${guild ? "wasn’t" : "weren’t"} placed`}
        </T>
        <View style={styles.releasedLine}>
          <T variant="resultLine" tone="textSuccess">{points(data.points ?? 0)}</T>
          {change ? (
            <>
              <View style={styles.mintDivider} />
              <T variant="resultLine" tone="textSuccess" numberOfLines={1} style={styles.shrink}>{change}</T>
            </>
          ) : null}
        </View>
        {next ? (
          <>
            <View style={[styles.rule, styles.releasedRule]} />
            <View style={styles.nextSeason}>
              <LeagueBadge ladder={ladder} tier={data.nextTier} size={88} label={false} />
              <View style={styles.nextText}>
                <T variant="sectionLabel" tone="textSecondary">Next season</T>
                <T variant="resultWordmark" style={[styles.nextName, { color: next.tone }]}>{next.name}</T>
              </View>
            </View>
            <View style={styles.nextNote}>
              <T variant="explanation" tone="textSecondary">
                {guild ? "Guilds start two tiers below their final league. Bronze is the lowest tier." : "Players start two tiers below their final league. Bronze is the lowest tier."}
              </T>
            </View>
          </>
        ) : null}
        <View style={next ? styles.releasedLinks : styles.releasedLinksShort}>{next ? historyLink : links}</View>
      </View>
    );
  }
  if (!mine) return <T>No result for this round.</T>;
  const gap = ahead?.points != null && mine.points != null ? ahead.points - mine.points + 1 : null;
  const ahead1 = mine.rank && gap ? `${gap} pts to take ${ordinal(mine.rank - 1)}` : null;
  const look = outlook(mine.rank, mine.toTier, data.tier);
  const left =
    data.phase === "active" ? compactLeft(data.endsAt - data.serverNow) + " left" : data.phase === "final" ? "In review" : "Final";
  const title = tier ? leagueTitle(tier, ladder) : guild ? "Guild league" : "Player league";
  const tint = outlookColor(look, true);
  return (
    <View>
      {/* S23/S03: the league heading opens the ladder (F15/S24). */}
      <Pressable
        testID="league-ranks"
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${round}, ${left}`}
        accessibilityHint="Shows every league rank"
        onPress={() => router.push({ pathname: "/frontier", params: { page: "leagues", section } })}
        style={({ pressed }) => [styles.heading, pressed && styles.pressed]}
      >
        <LeagueBadge ladder={ladder} tier={data.tier} size={64} label={false} />
        <View style={styles.headingText}>
          <T variant="leagueTitle" numberOfLines={1} style={tier && { color: tier.tone }}>{title}</T>
          <View style={styles.headingMeta}>
            <T variant="leagueMeta" tone="textSecondary">{round}</T>
            <Icon name="time" size={15} color={color.accent} />
            <T variant="leagueLeft" tone="textAccent">{left}</T>
          </View>
        </View>
        <Icon name="chevronRight" size={21} color={color.textSecondary} />
      </Pressable>
      <LandscapeHero source={BACKDROP_STILLS[guild ? "harvest" : "frost"]} height={168} fadeTop={63.8} fadeBottom={84}>
        {guild ? (
          mine.emblem ? <Crest id={mine.emblem} box={84} style={{ left: 153, top: 33 }} /> : null
        ) : (
          <Image source={largeSprite(normalizeAvatar(mine.look ?? {}))} resizeMode="stretch" accessibilityIgnoresInvertColors
            style={[styles.raceSprite, { imageRendering: "pixelated" } as object]} />
        )}
        <View style={styles.outlook} accessible accessibilityLabel={[mine.rank ? ordinal(mine.rank) : null, look.label].filter(Boolean).join(", ")}>
          <Icon name={outlookIcon[look.tone]} size={20} color={tint} />
          {mine.rank ? (
            <>
              <T variant="outlook" style={[styles.outlookRank, { color: tint }]}>{ordinal(mine.rank)}</T>
              <View style={[styles.outlookDivider, { backgroundColor: tint }]} />
            </>
          ) : null}
          <T variant="outlook" numberOfLines={1} style={[styles.shrink, { color: tint }]}>{look.label}</T>
        </View>
      </LandscapeHero>
      <View style={styles.race}>
        {data.rows?.map((p, i) => {
          const m = movement(p.rank, p.toTier, data.tier);
          const crest = guild && p.emblem ? <Emblem id={p.emblem} width={(38 * 16) / 19} /> : undefined;
          if (p.mine)
            return (
              <PinnedPlace
                key={p.rank ?? "own"}
                testID="league-own"
                rank={p.rank ? String(p.rank) : "–"}
                name={p.name ?? "You"}
                look={(p.look as Record<string, unknown> | null) ?? null}
                guild={guild}
                leading={guild && p.emblem ? <Emblem id={p.emblem} width={(42 * 16) / 19} /> : undefined}
                line={ahead1 ?? m.label}
                points={p.points ?? 0}
                accessibilityLabel={[p.rank ? ordinal(p.rank) : "Not placed", p.name ?? "You", guild ? "Your guild" : "You", ahead1 ?? m.label, p.points != null ? points(p.points) : null].filter(Boolean).join(", ")}
                style={[i ? styles.pinnedAfter : null, styles.pinnedBefore]}
              />
            );
          return (
            <StandingRow
              key={p.rank ?? "own" + i}
              rank={p.rank ?? "–"}
              name={p.name ?? "Private player"}
              look={(p.look as Record<string, unknown> | null) ?? null}
              leading={crest}
              points={p.points ?? 0}
              detail={m.label}
              detailColor={outlookColor(m, false)}
            />
          );
        })}
      </View>
      {guild ? (
        <StandingsLink highlight height={54} icon="shieldCheck" title="Your contribution" value={points(total)} testID="league-contribution"
          onPress={() => router.push({ pathname: "/frontier", params: { page: "contribution", section: "guilds" } })} style={styles.contribution} />
      ) : (
        <View style={styles.enrollment}>
          <FlatRow
            ruled
            height={54}
            title={data.enabled ? "Leave after this round" : "Join next round"}
            icon="flag"
            detail={data.enabled ? undefined : "Compete with players in your rank."}
            disabled={busy}
            onPress={enroll}
          />
          {failed && <Button label="Refresh league" onPress={reload} />}
        </View>
      )}
      <View style={guild ? styles.linksAfterContribution : null}>{links}</View>
    </View>
  );
}

/** A guild crest centred in the frame's square box (the art is 16 × 19). */
function Crest({ id, box, style }: { id: EmblemId; box: number; style: object }) {
  return (
    <View style={[styles.crest, { width: box, height: box }, style]}>
      <Emblem id={id} width={(box * 16) / 19} />
    </View>
  );
}

/** design/journeys S29: your share of the guild total this round, in its own pushed screen. */
export function GuildContribution({ data }: { data: League }) {
  const router = useRouter();
  const mine = data.rows?.find((p) => p.mine);
  const tier = leagueTier(data.tier);
  const total = data.contribution?.points ?? 0;
  const renewals = data.contribution?.renewals ?? 0;
  const guildTotal = mine?.points ?? 0;
  const name = mine?.name ?? "Your guild";
  const share = guildTotal > 0 ? Math.min(1, total / guildTotal) : 0;
  return (
    <View testID="league-contribution-screen">
      <LandscapeHero source={BACKDROP_STILLS.harvest} height={203} fadeTop={77.1} fadeBottom={101.5} style={styles.contributionScene}>
        {mine?.emblem ? <Crest id={mine.emblem} box={92} style={{ left: 149, top: 29 }} /> : null}
        {tier ? (
          <View style={styles.contributionBadge}>
            <LeagueBadge ladder="guild" tier={data.tier} size={58} label={false} />
          </View>
        ) : null}
      </LandscapeHero>
      <View style={styles.contributionMeta}>
        {[name, tier?.name, `Round ${data.round} of ${data.rounds}`].filter(Boolean).map((part, i) => (
          <View key={part} style={styles.metaPart}>
            {i ? <View style={styles.metaDivider} /> : null}
            <T variant="contributionMeta" numberOfLines={1}>{part}</T>
          </View>
        ))}
      </View>
      <T variant="contributionFigure" tone="textSuccess" align="center" style={styles.contributionFigure}>{`${total.toLocaleString("en")} pts`}</T>
      <View style={styles.contributionLine}>
        <T variant="explanation" tone="textSecondary" align="center">
          {data.contribution?.counted ? `You’re in ${name}’s top 15 this round.` : `Your points aren’t in ${name}’s total this round.`}
        </T>
      </View>
      <View style={styles.shareTrack} accessible accessibilityLabel={`Your contribution, ${total} of ${guildTotal} points`}>
        <View style={[styles.shareFill, { width: `${Math.round(share * 1000) / 10}%` }]} />
      </View>
      <View style={styles.shareLabel}>
        <T variant="sectionLabel" tone="textSuccess" style={styles.shrink}>Your contribution</T>
        <T variant="outlook">{`${total.toLocaleString("en")} of ${guildTotal.toLocaleString("en")} pts`}</T>
      </View>
      <View style={styles.contributionRows}>
        {[["New territories", total - renewals], ["Renewals", renewals]].map(([label, value]) => (
          <View key={label} style={styles.contributionRow}>
            <T variant="standingName" style={styles.shrink}>{label}</T>
            <T variant="contributionValue" tone="textSuccess">{String(value)}</T>
          </View>
        ))}
      </View>
      <View style={styles.contributionNote}>
        <T variant="explanation" tone="textSecondary">{`Each territory counts once for ${name}. Only the top 15 contributions count toward the guild total.`}</T>
      </View>
      <View style={styles.contributionLinks}>
        <FlatRow ruled height={56} title="Rules and rewards" icon="gift"
          onPress={() => router.push({ pathname: "/frontier", params: { page: "rules", section: "guilds" } })} />
      </View>
    </View>
  );
}

const outlookIcon: Record<Movement["tone"], IconName> = {
  up: "promote",
  down: "demote",
  hold: "hold",
  review: "timer",
  unplaced: "flag",
};
function outlookColor(m: Movement, strong: boolean) {
  if (m.tone === "up") return color.success;
  if (m.tone === "down") return color.danger;
  if (m.tone === "hold") return strong ? color.accent : color.textSecondary;
  return color.textSecondary;
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.65 },
  shrink: { flexShrink: 1 },
  rule: { height: 1, backgroundColor: journeys.rule },
  wideScene: { marginTop: -10 },
  crest: { position: "absolute", alignItems: "center", justifyContent: "flex-end" },
  // design/journeys F14.
  unseatedScene: { marginTop: 3 },
  unseatedTitle: { marginTop: 57 },
  unseatedBody: { marginTop: 29, paddingHorizontal: 2, lineHeight: 18 },
  unseatedAction: { marginTop: 63, gap: 10 },
  unseatedLinks: { marginTop: 43 },
  // S26: the landscape under the tabs at 152, the title at 393, the line at 450, the rule at 551, the body at 568,
  // Find a guild at 683 and the rules at 752.
  noGuildTitle: { marginTop: -17, height: 50 },
  noGuildLine: { marginTop: 7, minHeight: 65, marginHorizontal: 2, justifyContent: "center" },
  noGuildRule: { marginTop: 36 },
  noGuildBody: { marginTop: 16, minHeight: 80, marginHorizontal: 2, justifyContent: "center" },
  findGuild: { marginTop: 35, minHeight: 55 },
  noGuildLinks: { marginTop: 14 },
  // S25: the badge at 168, the kicker at 373, the title at 402, the line at 462, the rule at 522, next season at 546
  // and its note at 649, Season history at 753.
  settledBadge: { position: "absolute", top: 16, alignSelf: "center" },
  releasedKicker: { marginTop: -41, height: 18 },
  releasedTitle: { marginTop: 11, height: 52 },
  releasedLine: { marginTop: 8, height: 29, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  mintDivider: { width: 1, height: 17, marginHorizontal: 10.5, backgroundColor: color.success, opacity: 0.52 },
  releasedRule: { marginTop: 31 },
  nextSeason: { marginTop: 23, height: 88, marginLeft: -3, flexDirection: "row", alignItems: "center" },
  nextText: { marginLeft: 17, marginTop: 6 },
  nextName: { height: 45, lineHeight: 45 },
  nextNote: { marginTop: 15, minHeight: 65, marginHorizontal: 2, justifyContent: "center" },
  releasedLinks: { marginTop: 39 },
  releasedLinksShort: { marginTop: 24 },
  // S23/S03: the heading at 160 (badge 64 from x 18, title from 93), the landscape at 224, the outlook at 342 and
  // the race from 385.
  heading: { marginTop: -2, height: 64, marginLeft: -2, flexDirection: "row", alignItems: "center" },
  headingText: { flex: 1, marginLeft: 11, minWidth: 0, alignSelf: "flex-start" },
  headingMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 1, height: 23 },
  raceSprite: { position: "absolute", top: 25, left: 156.9, width: 76.1, height: 94 },
  outlook: {
    position: "absolute",
    top: 118,
    alignSelf: "center",
    minWidth: 236,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    borderRadius: 18,
    backgroundColor: journeys.background + "f5",
  },
  outlookRank: { marginLeft: 16.5 },
  outlookDivider: { width: 1, height: 14, marginHorizontal: 10.5, opacity: 0.52 },
  race: { marginTop: -7 },
  pinnedAfter: { marginTop: 6 },
  pinnedBefore: { marginBottom: 3.5 },
  enrollment: { marginTop: 13 },
  contribution: { marginTop: 8 },
  linksAfterContribution: { marginTop: 1 },
  // S29: the landscape right under the header at 106, the crest at 135 with the league badge at 186, the line at
  // 263, the figure at 323, the bar at 454, the rows from 533, the note at 665 and the rules at 755.
  contributionScene: { marginTop: -7 },
  contributionBadge: { position: "absolute", left: 197, top: 80 },
  contributionMeta: { marginTop: -46, height: 30, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  metaPart: { flexDirection: "row", alignItems: "center" },
  metaDivider: { width: 1, height: 15, marginHorizontal: 10.5, backgroundColor: journeys.text, opacity: 0.52 },
  contributionFigure: { marginTop: 30, height: 68 },
  contributionLine: { marginTop: 1, minHeight: 34, justifyContent: "center" },
  shareTrack: { marginTop: 28, marginHorizontal: 3, height: 12, borderRadius: 7, backgroundColor: journeys.rule, overflow: "hidden" },
  shareFill: { height: 12, borderRadius: 7, backgroundColor: color.success },
  shareLabel: { marginTop: 12, marginHorizontal: 3, height: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  contributionRows: { marginTop: 33 },
  contributionRow: { height: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 3, borderBottomWidth: 1, borderBottomColor: journeys.rule },
  contributionNote: { marginTop: 24, minHeight: 76, marginHorizontal: 2, justifyContent: "center" },
  contributionLinks: { marginTop: 14 },
});
