// The leagues (design/places frontier/giant 1 to 6): the giant is made of your league's metal and holds you and the player just
// ahead, or just behind if you are first. Guilds stand there with their emblem.
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { accountRpc } from "../auth/accountRpc";
import { points, type Entry } from "../competition/pieces";
import { Emblem } from "../guild/parts";
import type { EmblemId } from "../guild/types";
import { PlaceNavHeader, PlaceScreen, UnderScene, type PlaceArt } from "../places/PlaceScreen";
import { audio } from "../audio/audio";
import { leagueSound } from "../audio/results";
import { useSceneMoves } from "../places/Standing";
import { AppText as T, Appear, Button, Fill, LeagueBadge, color, places, usePlaceTheme } from "../ui";
import { aloneArt, duelArt, promotionArt, restArt } from "./GiantScene";
import { CrownFigure, DuelWords, GiantHeader, GiantMessage, InfoButton, LoadingRows, QuietLine, RaceRow, Under, placeWords } from "./GiantPieces";
import { PASS_MS, PROMOTION, duelOf, leagueMoment, type Moment, type Shown } from "./giant";
import { confirmedTier, leagueQualifying, leagueTier, leagueTitle, movement, type LeagueTier } from "./leagueTier";
import { compactLeft, ordinal } from "./model";
import { replaceShown } from "./shownLeague";
import { SummitMessage, SummitRow } from "./StandingsPieces";
import { HEADER, cloudsArt, peakArt, summitGround } from "./summit";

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
const NOTHING: Moment = { kind: "none" };

export type LeagueView = {
  data: League | null | undefined;
  guild: boolean;
  /** The league he is made of: the confirmed one, or the last one known while it is read again. */
  tier: LeagueTier | null;
  /** What is shown once: you moved up, or you passed somebody. Undefined while this phone looks up what it showed before. */
  moment: Moment | undefined;
  momentDone: () => void;
  reload: () => void;
};

/** One of your leagues with what changed since this phone last showed it. */
export function useLeague(account: string, guild: boolean, { value: data, reload }: { value: League | null | undefined; reload: () => void }, shown: boolean): LeagueView {
  const [found, setFound] = useState<{ data: League; moment: Moment } | null>(null);
  const [last, setLast] = useState<LeagueTier | null>(null);
  const confirmed = confirmedTier(data);
  if (confirmed && confirmed.rank !== last?.rank) setLast(confirmed);
  const released = data?.status === "released";
  useEffect(() => {
    const tier = confirmedTier(data)?.rank;
    if (!shown || !data || !tier) return;
    let live = true;
    const now: Shown = { round: data.round, tier, place: data.status === "ok" ? (data.rows?.find((row) => row.mine)?.rank ?? null) : null };
    void replaceShown(account, ladderOf(guild), now).then((before) => {
      if (!live) return;
      // A result says itself which league you leave.
      const up = data.status === "released" && tier > data.tier && (!before || before.tier < tier);
      setFound({ data, moment: up ? { kind: "promoted", from: data.tier } : leagueMoment(before, now) });
    });
    return () => {
      live = false;
    };
  }, [account, guild, data, shown]);
  const momentDone = useCallback(() => setFound((now) => now && { ...now, moment: NOTHING }), []);
  const needs = data?.status === "ok" || released;
  const moment = !needs || !confirmed ? NOTHING : found?.data === data ? found.moment : undefined;
  useLeagueSound(shown ? data : null, guild, moment);
  return { data, guild, tier: confirmed ?? last, moment, momentDone, reload };
}

/**
 * A result sounds once on this phone. When the giant breaks his shell the league sound is part of that; without his movement
 * it is heard alone.
 */
function useLeagueSound(data: League | null | undefined, guild: boolean, moment: Moment | undefined) {
  const moves = useSceneMoves();
  const shell = moment?.kind === "promoted";
  const change = !data || !moment ? null : data.status === "released" ? leagueSound(data.tier, data.settledTier) : shell ? "league-up" : null;
  const result = data && change ? `league ${ladderOf(guild)} ${data.status} ${data.endsAt}` : null;
  const sound = shell && moves ? null : change;
  useEffect(() => {
    // Marked as heard with the shell, so its end doesn't sound again.
    if (result) audio.playOnce(result, sound);
  }, [result, sound]);
}

const qualifying = (data: League, guild: boolean) => {
  const mine = data.rows?.find((p) => p.mine);
  return guild || !mine ? null : leagueQualifying(mine.points, mine.rank, data.phase);
};
const duel = ({ data, guild, moment }: LeagueView) =>
  data?.status === "ok" ? duelOf(data.rows ?? [], qualifying(data, guild)?.needed ?? null, moment?.kind === "passed") : null;
const leaving = ({ moment }: LeagueView) => (moment?.kind === "promoted" ? leagueTier(moment.from) : null);

/** The league whose colours the screen has. */
export function giantOfLeague(view: LeagueView) {
  return (leaving(view) ?? view.tier)?.id ?? (view.guild ? "gold" : "silver");
}

/** The scene behind a league. `look`: you, and `emblem`: your guild's, for results whose list isn't sent. */
export function leagueArt(view: LeagueView, look: unknown, emblem: EmblemId | null): PlaceArt {
  const { data, guild, tier, moment } = view;
  const giant = giantOfLeague(view);
  const own = guild ? { emblem } : { look };
  const from = leaving(view);
  if (from && tier) return promotionArt(from.id, tier.id, own, view.momentDone);
  // While the league is read again he stays awake in the metal he has.
  if (data === undefined || moment === undefined) return restArt(giant, !tier);
  if (data?.status === "released") return aloneArt(giant, own, data.place ?? null);
  const race = duel(view);
  if (!race || !tier) return restArt(giant);
  const held = (row: Peer | null) => row && { look: row.look ?? (row.mine ? look : null), emblem: guild ? row.emblem : null };
  return duelArt(tier.id, held(race.me)!, held(race.other), race.ahead, moment.kind === "passed" && race.ahead);
}

/** "Silver league ›" and its round. The name opens all leagues. */
export function LeagueHeader({ view, onInfo }: { view: LeagueView; onInfo: () => void }) {
  const router = useRouter();
  const { data, guild } = view;
  const ladder = ladderOf(guild);
  // A result belongs to the league you played in.
  const tier = leaving(view) ?? (data?.status === "released" ? leagueTier(data.tier) : null) ?? view.tier;
  const seated = data?.status === "ok" || data?.status === "released";
  const left = !data ? (data === null ? "Offline" : null) : data.status === "released" ? "Results" : data.status === "pending" ? "In review"
    : data.status !== "ok" ? null : data.phase === "active" ? compactLeft(data.endsAt - data.serverNow) + " left" : data.phase === "final" ? "In review" : "Final";
  const named = tier && (seated || data === undefined);
  return (
    <GiantHeader title={named ? leagueTitle(tier, "player") : guild ? "Guild leagues" : "League"} testID="league-ranks"
      mark={named ? <LeagueBadge ladder={ladder} tier={tier.rank} size={32} label={false} /> : undefined}
      opens="on" hint="Shows every league"
      onTitle={() => router.push({ pathname: "/frontier/[page]", params: { page: "leagues", section: guild ? "guilds" : "league" } })}
      loading={data === undefined} round={seated || data?.status === "pending" ? `Round ${data.round} of ${data.rounds}` : ""} left={left}
      actions={<InfoButton onPress={onInfo} />} />
  );
}

/** The words under a league's scene. */
export function LeagueBody({ view }: { view: LeagueView }) {
  const router = useRouter();
  const openTab = useOpenTab();
  const { data, guild, tier, moment, reload } = view;
  const giant = giantOfLeague(view);

  if (data === null)
    return (
      <>
        <Under to="rest" />
        <GiantMessage giant={giant} testID="league-offline" title="Can’t refresh leagues" line="Check your connection and try again.">
          <Button variant="secondary" icon="retry" label="Try again" onPress={reload} />
        </GiantMessage>
      </>
    );
  if (data === undefined || moment === undefined) return <><Under to="rest" /><LoadingRows giant={giant} label="Loading leagues" testID="league-loading" /></>;

  if (moment.kind === "promoted" && tier)
    return (
      <View testID="league-promoted" accessible accessibilityLiveRegion="polite" accessibilityLabel={`${guild ? "Your guild" : "You"} moved up to ${tier.name}`}>
        <Under to="rest" />
        <Appear delay={PROMOTION.break}>
          <T variant="giantResult" align="center" numberOfLines={1} adjustsFontSizeToFit style={{ color: tier.tone }}>{`Promoted to ${tier.name}`}</T>
        </Appear>
      </View>
    );
  if (data.status === "pending")
    return (
      <>
        <Under to="rest" />
        <GiantMessage giant={giant} testID="league-pending" title="Results in review" line="Places will appear after review and grouping.">
          <Button variant="secondary" icon="retry" label="Refresh" onPress={reload} />
        </GiantMessage>
      </>
    );
  if (data.status === "no_guild")
    return (
      <>
        <Under to="rest" />
        <GiantMessage giant={giant} testID="league-no-guild" title="Race as a guild" line="Join a guild to compete together. Your guild rank is separate from your player rank.">
          <Button icon="shield" label="Find a guild" onPress={() => openTab("/guild")} />
        </GiantMessage>
      </>
    );
  // The round has started without a seat for the viewer.
  if (data.status === "unseated")
    return (
      <>
        <Under to="rest" />
        <GiantMessage giant={giant} testID="league-unseated" title={guild ? "No guild seat this round" : "League unavailable"}
          line={guild ? "The roster was locked at the start of this round." : "Players enter automatically. We couldn’t load your league."}>
          {guild ? null : <Button variant="secondary" icon="retry" label="Refresh league" onPress={reload} />}
        </GiantMessage>
      </>
    );
  if (data.status === "released") {
    const played = leagueTier(data.tier);
    const settled = leagueTier(data.settledTier);
    const next = data.round === data.rounds ? leagueTier(data.nextTier) : null;
    const who = guild ? (data.name ?? "Your guild") : "You";
    const change = settled && played ? (settled.rank > played.rank ? `Promoted to ${settled.name}` : settled.rank < played.rank ? `Moved down to ${settled.name}` : `Stayed in ${settled.name}`) : null;
    const place = data.place ? `${who} finished ${ordinal(data.place)}` : `${who} ${guild ? "wasn’t" : "weren’t"} placed`;
    return (
      <View testID="league-released">
        <Under to="rest">{data.place ? <CrownFigure>{ordinal(data.place)}</CrownFigure> : null}</Under>
        <T variant="giantResult" align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={settled ? { color: settled.tone } : null}>{change ?? place}</T>
        <T variant="giantLine" align="center">{`${change ? `${place} with ` : ""}${points(data.points ?? 0)}`}</T>
        {next ? (
          <View style={[styles.next, { backgroundColor: places.giant[giant].line }]} accessible
            accessibilityLabel={`Next season, ${next.name}. ${guild ? "Guilds" : "Players"} start two tiers below their final league. Bronze is the lowest tier.`}>
            <LeagueBadge ladder={ladderOf(guild)} tier={next.rank} size={56} label={false} />
            <View style={styles.grow}>
              <T variant="ruleHead">{`Next season starts in ${next.name}`}</T>
              <T variant="ruleText" style={{ color: places.giant[giant].words }}>{`${guild ? "Guilds" : "Players"} start two leagues lower. Bronze is the lowest.`}</T>
            </View>
          </View>
        ) : null}
      </View>
    );
  }
  const race = duel(view);
  if (!race) return <><Under to="rest" /><GiantMessage giant={giant} title="No result for this round" line="Your league opens again with the next one." /></>;
  const named = (row: Peer) => ({ name: row.mine && !guild ? "You" : (row.name ?? "Private player"), points: row.points ?? null });
  const passed = moment.kind === "passed" && race.ahead;
  const rows = data.rows ?? [];
  return (
    <>
      <Under to="rest">
        <DuelWords figure={race.figure} unit={race.unit} ahead={race.ahead} left={named(race.me)} right={race.other && named(race.other)} after={passed ? PASS_MS - 300 : 0} />
      </Under>
      <Appear>
        {rows.map((p, i) => {
          const m = movement(p.rank, p.toTier, data.tier);
          const { name } = named(p);
          const note = p.mine ? (qualifying(data, guild)?.detail ?? m.label) : m.label;
          const tint = m.tone === "down" ? places.sinking : p.mine ? places.own : undefined;
          return (
            <RaceRow key={p.rank ?? "row" + i} league giant={giant} testID={p.mine ? "league-own" : undefined} mine={p.mine} rank={p.rank ? String(p.rank) : "–"} name={name} look={p.look ?? (p.mine && !guild ? {} : null)}
              crest={guild && p.emblem ? <Emblem id={p.emblem} width={29} /> : undefined} points={p.points ?? null} note={note} noteColor={tint} line={i < rows.length - 1 && !rows[i + 1].mine}
              label={placeWords(p.rank ?? null, p.mine && guild ? `${name}, your guild` : name, p.points ?? null, note)} />
          );
        })}
        {guild ? (
          <QuietLine giant={giant} testID="league-contribution" icon="shieldCheck" text="Your contribution" action={points(data.contribution?.points ?? 0)} label={`Your contribution, ${points(data.contribution?.points ?? 0)}`}
            onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "contribution", section: "guilds" } })} />
        ) : null}
      </Appear>
    </>
  );
}

/** Your share of the guild total this round (27), on a peak of its own. */
export function GuildContribution({ data, onBack, reload }: { data: League | null | undefined; onBack: () => void; reload: () => void }) {
  const ok = data?.status === "ok" ? data : null;
  const tier = leagueTier(ok?.tier);
  const emblem = ok ? emblemOf(ok) : null;
  return (
    <PlaceScreen testID="frontier-contribution" place="summit" headerPlace="summitHeader" ground={summitGround} contentKey={ok ? "share" : "none"}
      art={ok ? peakArt("plain", HEADER.pushed, { emblem, badge: tier ? { ladder: "guild", tier: tier.rank, size: 66, y: 276 } : undefined }) : data === null ? cloudsArt(HEADER.pushed) : peakArt("dusk", HEADER.pushed)}
      header={<PlaceNavHeader title="Your contribution" onBack={onBack} />}>
      {(bottom) => (
        <UnderScene from={ok ? 428 : 470} headerEnd={HEADER.pushed} bottom={bottom}>
          {ok ? <Share data={ok} />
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

function Share({ data }: { data: League }) {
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
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  action: { marginTop: 31 },
  next: { marginTop: 24, minHeight: 84, borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", gap: 14 },
  shareFigure: { marginTop: 4 },
  shareLine: { marginTop: 8 },
  shareTrack: { marginTop: 18, height: 10, borderRadius: 5, overflow: "hidden" },
  shareFill: { height: 10, borderRadius: 5, backgroundColor: color.success },
  shareLabel: { marginTop: 8, marginBottom: 9, flexDirection: "row", alignItems: "center" },
  shareNote: { marginTop: 14, marginBottom: 7, marginHorizontal: 10 },
  figure: { marginLeft: 12 },
});
