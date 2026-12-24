// The leagues on the mountain (design/places frontier 21 to 32): your ledge with the one above and the one below, players at
// night and guilds at sunset, and one result on its own peak.
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { accountRpc } from "../auth/accountRpc";
import { points, type Entry } from "../competition/pieces";
import { Emblem } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { AppText as T, Appear, Button, Fill, Icon, LeagueBadge, Tap, color, haptics, places, usePlaceTheme, type IconName } from "../ui";
import { firstTime, ledgeRows } from "./ledge";
import { leagueQualifying, leagueTier, leagueTitle, movement, outlook, type Movement } from "./leagueTier";
import { compactLeft, ordinal } from "./model";
import { PinnedPlace, StandingRow, SummitMessage, SummitRow } from "./StandingsPieces";
import { Stage } from "./StandingsPanel";
import { HEADER, campsArt, peakArt, podiumArt, summitGround, trailArt } from "./summit";

type Peer = Omit<Entry, "score" | "name"> & { name: string | null; points: number | null; toTier: number | null };
export type League = {
  status: "ok" | "disabled" | "pending" | "unseated" | "no_guild" | "released";
  round: number;
  rounds: number;
  endsAt: number;
  serverNow: number;
  phase: string;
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


const ladderOf = (guild: boolean) => (guild ? "guild" : "player");
const emblemOf = (data: League) => data.rows?.find((p) => p.mine)?.emblem ?? null;

/** The result that has already been celebrated on this phone since the app opened. */
const celebrated = new WeakMap<League, boolean>();
const isNews = (data: League, guild: boolean) => {
  if (!celebrated.has(data)) celebrated.set(data, firstTime(`league ${guild} ${data.round} ${data.settledTier} ${data.place} ${data.points}`));
  return celebrated.get(data);
};

/**
 * The scene behind a league. `look`: you, and `emblem`: your guild's, for results whose list isn't sent. Undefined: still
 * loading; null: the read failed.
 */
export function leagueArt(data: League | null | undefined, guild: boolean, header: number, look: unknown, emblem: EmblemId | null): PlaceArt {
  if (data === undefined) return podiumArt(guild ? "sunset" : "night", header);
  if (data === null) return podiumArt("clouds", header);
  if (data.status === "pending") return peakArt("dusk", header);
  if (data.status === "no_guild") return trailArt("meadow", header, { emblems: ["northgate", "heron", "mossgate"] });
  if (data.status === "unseated") return trailArt("meadow", header, guild ? { emblems: emblem ? [emblem] : [] } : { look });
  if (data.status === "released") {
    const settled = leagueTier(data.settledTier);
    const badge = settled ? { ladder: ladderOf(guild), tier: settled.rank, size: guild ? 88 : 72, y: guild ? 256 : 269 } as const : undefined;
    return guild ? peakArt("plain", header, { emblem, badge }) : peakArt("night", header, { look, badge, fresh: isNews(data, guild) });
  }
  const standing = ledgeRows(data.rows ?? [], (p) => !!(guild ? p.emblem : p.look));
  return campsArt(ladderOf(guild), leagueTier(data.tier), header, standing.map((p, i) => ({ key: p.name ?? String(i), look: p.look ?? look, emblem: p.emblem })));
}

/** The words under a league's scene. */
export function LeagueBody({ data, guild, header, reload }: { data: League | null | undefined; guild: boolean; header: number; reload: () => void }) {
  const router = useRouter();
  const openTab = useOpenTab();
  const place = usePlaceTheme()!;
  const scale = useSceneScale();
  const section = guild ? "guilds" : "league";
  const openRules = () => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section } });
  const openHistory = () => router.push({ pathname: "/frontier/[page]", params: { page: "history" } });
  const rulesLink = (rule = false) => <SummitRow icon="gift" title="Rules and rewards" rule={rule} onPress={openRules} />;
  const historyLink = <SummitRow icon="history" title="Season history" onPress={openHistory} />;

  if (!data)
    return (
      <>
        <Stage to={566} header={header} />
        {data === undefined ? (
          <Appear delay={180} rise={0}><T variant="placeLine" tone="textSecondary" align="center">Loading leagues…</T></Appear>
        ) : (
          <SummitMessage testID="league-offline" title="Can’t refresh leagues" line="Check your connection and try again.">
            <Button variant="secondary" icon="retry" label="Try again" onPress={reload} style={styles.action} />
          </SummitMessage>
        )}
      </>
    );
  const tier = leagueTier(data.tier);
  const ladder = ladderOf(guild);
  const round = `Round ${data.round} of ${data.rounds}`;

  if (data.status === "pending")
    return (
      <>
        <Stage to={470} header={header} />
        <SummitMessage testID="league-pending" title="Results in review" line={"Standings will appear after review\nand grouping."}>
          <Button variant="secondary" icon="retry" label="Refresh" onPress={reload} style={styles.action} />
        </SummitMessage>
      </>
    );
  if (data.status === "no_guild")
    return (
      <View testID="league-no-guild">
        <Stage to={450} header={header} />
        <T variant="campHeading" align="center" accessibilityRole="header">Race as a guild</T>
        <T variant="placeLine" tone="textSecondary" align="center" style={styles.raceLine}>Join a guild to compete together. Your guild rank is separate from your player rank.</T>
        <T variant="placeLine" tone="textSecondary" align="center" style={styles.raceRule}>Each territory counts once per guild per round. Your top 15 contributors set the guild score.</T>
        <Button icon="shield" label="Find a guild" onPress={() => openTab("/guild")} style={styles.findGuild} />
        <View style={styles.afterButton}>{rulesLink()}</View>
      </View>
    );
  // The round has started without a seat for the viewer.
  if (data.status === "unseated")
    return (
      <>
        <Stage to={470} header={header} />
        <SummitMessage testID="league-unseated" title={guild ? "No guild seat this round" : "League unavailable"}
          line={guild ? "The roster was locked at the start\nof this round." : "Players enter automatically. We couldn’t load your league."}>
          {guild ? null : <Button variant="secondary" icon="retry" label="Refresh league" onPress={reload} style={styles.action} />}
          <View style={guild ? styles.links : styles.afterButton}>{rulesLink(true)}{historyLink}</View>
        </SummitMessage>
      </>
    );
  if (data.status === "released") {
    const settled = leagueTier(data.settledTier);
    const last = data.round === data.rounds;
    const next = last ? leagueTier(data.nextTier) : null;
    const who = guild ? (data.name ?? "Your guild") : "You";
    const change = settled && tier ? (settled.rank > tier.rank ? `Promoted to ${settled.name}` : settled.rank < tier.rank ? `Moved down to ${settled.name}` : `Stayed in ${settled.name}`) : null;
    return (
      <View testID="league-released">
        <Stage to={guild ? 446 : 452} header={header} />
        <T variant="peakKicker" tone="textAccent" align="center">{`${round}  ·  ${last ? "Final" : "Results"}`}</T>
        <T variant={guild ? "campHeading" : "resultHeading"} align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={styles.releasedTitle}>
          {data.place ? `${who} finished ${ordinal(data.place)}` : `${who} ${guild ? "wasn’t" : "weren’t"} placed`}
        </T>
        <T variant="resultLine" tone="textSuccess" align="center" style={styles.releasedLine}>{[points(data.points ?? 0), change].filter(Boolean).join("  ·  ")}</T>
        {next ? (
          <View style={[styles.next, { backgroundColor: place.surface }]} accessible
            accessibilityLabel={`Next season, ${next.name}. ${guild ? "Guilds" : "Players"} start two tiers below their final league. Bronze is the lowest tier.`}>
            <LeagueBadge ladder={ladder} tier={next.rank} size={72} label={false} />
            <View style={styles.nextText}>
              <T variant="hiddenLine" tone="textSecondary">Next season</T>
              <T variant="stateHeading" style={{ color: next.tone }}>{next.name}</T>
              <T variant="roundMeta" tone="textSecondary">{`${guild ? "Guilds" : "Players"} start two tiers below their final league. Bronze is the lowest tier.`}</T>
            </View>
          </View>
        ) : null}
        <View style={next ? styles.afterNext : styles.links}>{next ? null : rulesLink(true)}{historyLink}</View>
      </View>
    );
  }
  const mine = data.rows?.find((p) => p.mine);
  if (!mine) return <><Stage to={498} header={header} /><T variant="placeLine" tone="textSecondary" align="center">No result for this round.</T></>;
  const ahead = data.rows?.find((p) => p.rank && p.rank === (mine.rank ?? 0) - 1);
  const gap = ahead?.points != null && mine.points != null ? ahead.points - mine.points + 1 : null;
  const toNext = mine.rank && gap ? `${gap} ${gap === 1 ? "pt" : "pts"} to take ${ordinal(mine.rank - 1)}` : null;
  // Below ten national cells the player has no place yet: show the way to qualifying instead of "Not placed".
  const qualifying = guild ? null : leagueQualifying(mine.points, mine.rank, data.phase);
  const look = outlook(mine.rank, mine.toTier, data.tier);
  const left = data.phase === "active" ? compactLeft(data.endsAt - data.serverNow) + " left" : data.phase === "final" ? "In review" : "Final";
  const title = tier ? leagueTitle(tier, ladder) : guild ? "Guild league" : "Player league";
  const tint = outlookColor(look, true, place.textSecondary);
  return (
    <Appear>
      <Stage to={guild ? 494 : 498} header={header}>
        {/* The league's name opens the whole mountain. */}
        <Tap testID="league-ranks" accessibilityRole="button" accessibilityLabel={`${title}, ${round}, ${left}`} accessibilityHint="Shows every league rank" style={styles.heading}
          onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "leagues", section } })}>
          <LeagueBadge ladder={ladder} tier={data.tier} size={60} label={false} />
          <View style={styles.headingText}>
            <T variant="leagueTitle" chrome numberOfLines={1} style={tier && { color: tier.tone }}>{title}</T>
            <View style={styles.headingMeta}>
              <T variant="roundMeta" chrome numberOfLines={1}>{round}</T>
              <T variant="roundLeft" chrome tone="textAccent" numberOfLines={1}>{left}</T>
            </View>
          </View>
          <Icon name="chevronRight" size={20} color={color.textPrimary} />
        </Tap>
        <View style={[styles.outlookAt, { top: (455 - header) * scale }]} pointerEvents="none">
          <View testID="league-outlook" style={styles.outlook} accessible accessibilityLabel={[mine.rank ? ordinal(mine.rank) : null, look.label].filter(Boolean).join(", ")}>
            <Icon name={outlookIcon[look.tone]} size={17} color={tint} />
            <T variant="outlook" chrome numberOfLines={1} style={{ color: tint }}>{[mine.rank ? ordinal(mine.rank) : null, look.label].filter(Boolean).join("  ·  ")}</T>
          </View>
        </View>
      </Stage>
      {data.rows?.map((p, i) => {
        const m = movement(p.rank, p.toTier, data.tier);
        const crest = guild && p.emblem ? <Emblem id={p.emblem} width={32} /> : undefined;
        if (p.mine) {
          const line = toNext ?? qualifying?.detail ?? m.label;
          return (
            <PinnedPlace
              key={p.rank ?? "own"}
              tight
              testID="league-own"
              rank={p.rank ? String(p.rank) : "–"}
              name={guild ? `${p.name ?? "Your guild"}  ·  Your guild` : (p.name ?? "You")}
              look={p.look}
              crest={crest}
              line={line}
              points={p.points ?? 0}
              progress={qualifying?.progress ?? null}
              accessibilityLabel={[p.rank ? ordinal(p.rank) : "Not placed", p.name ?? "You", guild ? "Your guild" : "You", line, p.points != null ? points(p.points) : null].filter(Boolean).join(", ")}
              style={i ? styles.pinned : styles.pinnedFirst}
            />
          );
        }
        return (
          <StandingRow
            key={p.rank ?? "row" + i}
            tight
            rank={p.rank ?? "–"}
            name={p.name ?? "Private player"}
            look={p.look}
            crest={crest}
            points={p.points ?? 0}
            detail={m.label}
            detailColor={outlookColor(m, false, place.textSecondary)}
            style={guild ? undefined : styles.rowGap}
          />
        );
      })}
      {guild ? (
        <Tap testID="league-contribution" accessibilityRole="button" accessibilityLabel={`Your contribution, ${points(data.contribution?.points ?? 0)}`} style={[styles.contribution, { backgroundColor: place.button }]}
          onPress={() => {
            haptics.selection();
            router.push({ pathname: "/frontier/[page]", params: { page: "contribution", section: "guilds" } });
          }}>
          <Icon name="shieldCheck" size={20} color={color.textPrimary} />
          <T variant="stubTitle" numberOfLines={1} style={styles.grow}>Your contribution</T>
          <T variant="sheetRowStrong" numberOfLines={1}>{points(data.contribution?.points ?? 0)}</T>
          <Icon name="chevronRight" size={18} color={color.textPrimary} />
        </Tap>
      ) : null}
      <View style={guild ? styles.halvesGuild : styles.halves}>
        <Half label="Rules and rewards" onPress={openRules} />
        <Half label="Season history" onPress={openHistory} />
      </View>
    </Appear>
  );
}

/** One of two quiet buttons side by side. */
function Half({ label, onPress }: { label: string; onPress: () => void }) {
  const place = usePlaceTheme()!;
  return (
    <Tap accessibilityRole="button" accessibilityLabel={label} hitSlop={{ top: 1, bottom: 1 }} style={[styles.half, { backgroundColor: place.surface }]}
      onPress={() => {
        haptics.selection();
        onPress();
      }}>
      <T variant="outlook" align="center">{label}</T>
    </Tap>
  );
}

/** Your share of the guild total this round (27), on a peak of its own. */
export function GuildContribution({ data, onBack, reload }: { data: League | null | undefined; onBack: () => void; reload: () => void }) {
  const router = useRouter();
  const ok = data?.status === "ok" ? data : null;
  const tier = leagueTier(ok?.tier);
  const emblem = ok ? emblemOf(ok) : null;
  return (
    <PlaceScreen testID="frontier-contribution" place="summit" headerPlace="summitHeader" ground={summitGround} contentKey={ok ? "share" : "none"}
      art={ok ? peakArt("plain", HEADER.pushed, { emblem, badge: tier ? { ladder: "guild", tier: tier.rank, size: 66, y: 276 } : undefined }) : data === null ? podiumArt("clouds", HEADER.pushed) : peakArt("dusk", HEADER.pushed)}
      header={<PlaceNavHeader title="Your contribution" onBack={onBack} />}>
      {(bottom) => (
        <UnderScene from={ok ? 428 : 470} headerEnd={HEADER.pushed} bottom={bottom}>
          {ok ? <Share data={ok} openRules={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: "guilds" } })} />
            : data === null ? (
              <SummitMessage title="Can’t refresh leagues" line="Check your connection and try again.">
                <Button variant="secondary" icon="retry" label="Try again" onPress={reload} style={styles.action} />
              </SummitMessage>
            ) : <T variant="placeLine" tone="textSecondary" align="center">{data === undefined ? "Loading your contribution…" : "Your guild has no race this round."}</T>}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

function Share({ data, openRules }: { data: League; openRules: () => void }) {
  const place = usePlaceTheme()!;
  const mine = data.rows?.find((p) => p.mine);
  const tier = leagueTier(data.tier);
  const total = data.contribution?.points ?? 0;
  const renewals = data.contribution?.renewals ?? 0;
  const guildTotal = mine?.points ?? 0;
  const name = mine?.name ?? "Your guild";
  const share = guildTotal > 0 ? Math.min(1, total / guildTotal) : 0;
  const figure = (value: number) => <T variant="contributionValue" tone="textSuccess" style={styles.figure}>{value.toLocaleString("en")}</T>;
  return (
    <View testID="league-contribution-screen">
      <T variant="peakKicker" align="center" numberOfLines={1}>{[name, tier?.name, `Round ${data.round} of ${data.rounds}`].filter(Boolean).join("  ·  ")}</T>
      <T variant="contributionFigure" tone="textSuccess" align="center" style={styles.shareFigure}>{points(total)}</T>
      <T variant="placeLine" tone="textSecondary" align="center" style={styles.shareLine}>
        {data.contribution?.counted ? `You’re in ${name}’s top 15 this round.` : `Your points aren’t in ${name}’s total this round.`}
      </T>
      <View style={[styles.shareTrack, { backgroundColor: place.track! }]} accessible accessibilityLabel={`Your contribution, ${total} of ${guildTotal} points`}>
        <Fill share={share} style={styles.shareFill} />
      </View>
      <View style={styles.shareLabel}>
        <T variant="hiddenLine" tone="textSecondary" style={styles.grow}>Your contribution</T>
        <T variant="outlook">{`${total.toLocaleString("en")} of ${guildTotal.toLocaleString("en")} pts`}</T>
      </View>
      <SummitRow icon="flag" title="New territories" rule trailing={figure(total - renewals)} />
      <SummitRow icon="retry" title="Renewals" rule trailing={figure(renewals)} />
      <T variant="pinnedLine" tone="textSecondary" align="center" style={styles.shareNote}>{`Each territory counts once for ${name}. Only the top 15 contributions count toward the total.`}</T>
      <SummitRow icon="gift" title="Rules and rewards" onPress={openRules} />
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
function outlookColor(m: Movement, strong: boolean, quiet: string) {
  if (m.tone === "up") return color.success;
  if (m.tone === "down") return places.fall;
  return m.tone === "hold" && strong ? color.accent : quiet;
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  action: { marginTop: 31 },
  afterButton: { marginTop: 14 },
  links: { marginTop: 43 },
  raceLine: { marginTop: 15 },
  raceRule: { marginTop: 14, marginHorizontal: -10 },
  findGuild: { marginTop: 26 },
  // The heading at 194 from x 16 to 370, 60 tall.
  heading: { marginTop: 4, marginLeft: 16, marginRight: 20, height: 60, flexDirection: "row", alignItems: "center", gap: 10 },
  headingText: { flex: 1, minWidth: 0, gap: 1 },
  headingMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  outlookAt: { position: "absolute", left: 16, right: 16, alignItems: "center" },
  outlook: { minHeight: 32, minWidth: 180, borderRadius: 16, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, backgroundColor: "#1a2036f2" },
  rowGap: { marginBottom: 2 },
  pinned: { marginTop: 3, marginBottom: 5 },
  pinnedFirst: { marginTop: 2, marginBottom: 6 },
  contribution: { marginTop: 4, marginHorizontal: -4, minHeight: 48, borderRadius: 14, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  halves: { marginTop: 18, flexDirection: "row", gap: 8 },
  halvesGuild: { marginTop: 8, flexDirection: "row", gap: 8 },
  half: { flex: 1, minHeight: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  releasedTitle: { marginTop: 6 },
  releasedLine: { marginTop: 11 },
  next: { marginTop: 25, minHeight: 118, borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", gap: 14 },
  nextText: { flex: 1, gap: 2 },
  afterNext: { marginTop: 16 },
  shareFigure: { marginTop: 4 },
  shareLine: { marginTop: 8 },
  shareTrack: { marginTop: 18, height: 10, borderRadius: 5, overflow: "hidden" },
  shareFill: { height: 10, borderRadius: 5, backgroundColor: color.success },
  shareLabel: { marginTop: 8, marginBottom: 9, flexDirection: "row", alignItems: "center" },
  shareNote: { marginTop: 14, marginBottom: 7, marginHorizontal: 10 },
  figure: { marginLeft: 12 },
});
