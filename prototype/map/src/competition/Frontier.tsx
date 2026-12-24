import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { useEconomy } from "../economy/EconomyProvider";
import { miniSprite, itemIcon } from "../avatar/sprites";
import {
  AppText as T,
  ArtRow,
  BlockHead,
  Button,
  FlatRow,
  Icon,
  InfoNotice,
  FactRow,
  MetaLine,
  Segmented,
  SwitchRow,
  Appear,
  Tap,
  color,
  useReduceMotion,
  usePlaceTheme,
  placeThemes,
} from "../ui";
import { competitionApi } from "./api";
import { countdownText, raceGap, roundPhase } from "./model";
import type { Board, CompetitionState, Round, HistoryRound, BoardView, MyRound } from "./types";
import { Countdown, Glints, Rise, RankRow, ContributionRow, SeasonHero, center, points, type Entry } from "./pieces";
import { Emblem } from "../guild/parts";
import { items } from "./art";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { useGuild } from "../guild/GuildProvider";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { GuildContribution, leagueRead } from "../scoreboard/LeaguePanel";
import { LeagueLadder } from "../scoreboard/LeagueLadder";
import { SummitRow } from "../scoreboard/StandingsPieces";
import { HEADER, peakArt, podiumArt, summitGround } from "../scoreboard/summit";
import { useRead } from "./useRead";
import { ordinal } from "../scoreboard/model";

const date = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
const title = (r: Round) =>
  r.season + " · Round " + r.round + (r.rounds ? " of " + r.rounds : "");
const names = {
  board: "Frontier",
  members: "Contributions",
  rules: "Competition rules",
  history: "Season history",
  season: "Season",
  results: "Round results",
  reward: "Your rewards",
  gear: "Seasonal gear",
  reset: "Season change",
  leagues: "Leagues",
  contribution: "Your contribution",
};
type Page = keyof typeof names;
type Api = ReturnType<typeof competitionApi>;
function useApi() {
  const account = useAccountId();
  return useMemo(() => competitionApi(account), [account]);
}
function Waiting({ failed, reload }: { failed: boolean; reload: () => void }) {
  return failed ? (
    <View style={styles.waiting}>
      <T variant="blockHeading" align="center">Frontier unavailable</T>
      <T variant="explanation" tone="textSecondary" align="center">Check your connection and try again.</T>
      <Button label="Try again" onPress={reload} />
    </View>
  ) : (
    <Appear delay={180} rise={0} style={[center, { padding: 40, gap: 12 }]}>
      <ActivityIndicator color={color.accent} />
      <T>Loading Frontier…</T>
    </Appear>
  );
}
/** A short state in the screen's own words (no card): an ExtraBold 18 head over Medium 15 text. */
function Note({ heading, body }: { heading: string; body: string }) {
  return (
    <View style={styles.note}>
      <T variant="blockHeading">{heading}</T>
      <T variant="explanation" tone="textSecondary">{body}</T>
    </View>
  );
}
const pointWords = (n: number) => n.toLocaleString("en") + (n === 1 ? " point" : " points");
function places(rows: NonNullable<BoardView["rows"]>): Entry[] {
  return rows.map((r) => ({ ...r, score: r.points }));
}
/** Every confirmed, visible place as a ruled row (design/journeys F05 to F07). */
function Standings({ entries }: { entries: Entry[] }) {
  const scored = entries.filter((e) => e.score > 0);
  if (!scored.length)
    return (
      <T variant="explanation" tone="textSecondary">
        No scores to show. Only confirmed, visible scores appear here.
      </T>
    );
  return (
    <View>
      {scored.map((entry, i) => (
        <RankRow key={entry.rank + ":" + entry.name} entry={entry} place={i + 1} />
      ))}
    </View>
  );
}
function Choices({
  labels,
  value,
  change,
}: {
  labels: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <Segmented
      label={labels.join(" or ")}
      options={labels.map((v) => ({ label: v, value: v }))}
      value={value}
      onChange={change}
    />
  );
}
/** "Beta preseason | Round 1 | 59m left": the race's facts, the time counting down while the screen is open. */
function RaceMeta({ items, duration, before, after }: { items: string[]; duration?: number; before?: string; after?: string }) {
  const [start] = useState(Date.now);
  const [left, update] = useState(duration ?? 0);
  useFocusEffect(
    useCallback(() => {
      if (duration === undefined) return;
      const timer = setInterval(() => update(duration - (Date.now() - start)), 10000);
      return () => clearInterval(timer);
    }, [duration, start]),
  );
  const time =
    duration === undefined ? null : left <= 0 ? "Updating" : (before ?? "") + (left < 60000 ? "<1m" : countdownText(left)) + (after ?? "");
  return <MetaLine items={[...items, ...(time ? [time] : [])]} style={styles.raceMeta} />;
}
/** "2d 6h" (design/journeys F01): the two largest units, unpadded. */
function resetText(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  const d = Math.floor(minutes / 1440),
    h = Math.floor((minutes % 1440) / 60),
    m = minutes % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}
type SeasonState = ReturnType<typeof useSeasonState>;
/** The season, its running round and what comes next; read again when a phase ends while the screen is open. */
export function useSeasonState() {
  const api = useApi();
  const { value: data, reload } = useRead(useCallback(() => api.state(), [api]));
  const deadline = data?.current?.endsAt ?? data?.upcoming?.[0]?.startsAt ?? data?.season?.endsAt;
  const release = data?.latest?.status === "final" ? data.latest.releaseAt : null;
  const boundary = Math.min(deadline ?? Infinity, release ?? Infinity);
  useFocusEffect(
    useCallback(() => {
      if (!data || !Number.isFinite(boundary) || boundary <= data.now) return;
      const timer = setTimeout(reload, Math.min(2147483647, boundary - data.now + 500));
      return () => clearTimeout(timer);
    }, [boundary, data, reload]),
  );
  return { api, data, reload };
}
function useGo(): Go {
  const router = useRouter();
  return (page, round, number, mode) =>
    router.push({
      pathname: "/frontier/[page]",
      params: { page, ...(round && { id: round }), ...(number && { season: String(number) }), ...(mode && { mode }) },
    });
}
/** The season after this one, under the guild's league. */
export function NextSeason({ season }: { season: { name: string; startsAt: number } }) {
  return <View style={styles.nextSeason}><Note heading={season.name} body={"Starts " + date(season.startsAt)} /></View>;
}
/** The guild race alone, where geographic standings don't exist: over the foot of the mountain. */
export function GuildRace({ season: { api, data, reload } }: { season: SeasonState }) {
  const go = useGo();
  if (!data) return <Waiting failed={data === null} reload={reload} />;
  const { current, latest, season: active } = data;
  const upcoming = data.upcoming ?? [];
  const round = current ?? upcoming[0];
  const countdown = round ? roundPhase(round, data.now) : null;
  const deadline = round ? (current?.endsAt ?? upcoming[0]?.startsAt) : active?.endsAt;
  const roundName = current
    ? "Round " + current.round + (current.rounds ? " of " + current.rounds : "")
    : upcoming.length
      ? "Upcoming"
      : "Between rounds";
  const meta = (
    <RaceMeta
      key={data.now}
      items={[active?.name, roundName].filter((v): v is string => !!v)}
      duration={deadline ? (countdown?.msLeft ?? deadline - data.now) : undefined}
      before={countdown?.phase === "running" ? undefined : countdown?.phase === "upcoming" ? "Starts in " : "Reset in "}
      after={countdown?.phase === "running" ? " left" : undefined}
    />
  );
  const links = (
    <>
      {latest && (
        <SummitRow rule icon="star" title={latest.status === "final" ? "Under review" : latest.status === "cancelled" ? "Round cancelled" : "Round results"} onPress={() => go("results", latest.id)} />
      )}
      {active ? <SummitRow rule icon="flag" title={active.name} onPress={() => go("season")} /> : null}
      <SummitRow rule icon="gift" title="Rules and rewards" onPress={() => go("rules")} />
      <SummitRow rule={active?.kind === "official"} icon="history" title="Season history" onPress={() => go("history")} />
      {active?.kind === "official" && <SummitRow icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, active.number!)} />}
    </>
  );
  return (
    <>
      {current ? (
        <RoundPanel key={current.id} api={api} id={current.id} page="overview" go={go} mode="guild" meta={meta} links={links} />
      ) : (
        <>
          <View>
            <BlockHead title="Guild race" />
            {meta}
          </View>
          <T variant="placeLine" tone="textSecondary">
            {upcoming.length ? "Join a guild before the roster locks or compete individually." : "The next round hasn’t been scheduled yet."}
          </T>
          {upcoming.map((r) => (
            <View key={r.id} style={styles.upcoming}>
              <BlockHead title={title(r)} />
              <T variant="placeLine" tone="textSecondary">Starts {date(r.startsAt)}</T>
              <Countdown seconds={Math.floor(roundPhase(r, data.now).msLeft / 1000)} />
            </View>
          ))}
          <View style={styles.raceLinks}>{links}</View>
        </>
      )}
      {data.nextSeason ? <NextSeason season={data.nextSeason} /> : null}
    </>
  );
}

/** Everything behind the tab: rules, history, a season, results. Pushed above the tabs. */
export function FrontierPage() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (!page || !Object.hasOwn(names, page)) return <Redirect href="/frontier" />;
  if (page === "leagues" || page === "contribution") return <LeaguePage page={page} />;
  return <SeasonPage view={page as Page} />;
}
/** The league pages need the leagues only. */
function LeaguePage({ page }: { page: "leagues" | "contribution" }) {
  const account = useAccountId();
  const { look } = useEconomy();
  const { state } = useGuild();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const player = useRead(useCallback(() => leagueRead(account, false), [account]));
  const guild = useRead(useCallback(() => leagueRead(account, true), [account]));
  const back = useBack();
  if (page === "contribution") return <GuildContribution data={guild.value} reload={guild.reload} onBack={back} />;
  return <LeagueLadder player={player.value} guild={guild.value} initial={section === "guilds" ? "guild" : "player"} look={look} emblem={state?.guild?.emblem ?? null} onBack={back} />;
}
function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace("/frontier"));
}
function SeasonPage({ view }: { view: Page }) {
  const { id, season, mode, section } = useLocalSearchParams<{ id?: string; season?: string; mode?: Board; section?: string }>();
  const go = useGo();
  const back = useBack();
  const { look } = useEconomy();
  const { api, data, reload } = useSeasonState();
  const active = data?.season;
  const boardMode = mode && ["walk", "run", "cycle"].includes(mode) ? mode : "guild";
  if (view === "season") return <Season api={api} season={Number(season) || active?.id} state={data} reload={reload} go={go} onBack={back} />;
  if (view === "reset")
    return (
      <PlaceScreen testID="frontier-reset" place="summit" headerPlace="summitHeader" ground={summitGround} art={peakArt("dusk", HEADER.pushed, { look })}
        header={<PlaceNavHeader title={names.reset} onBack={back} />}>
        {(bottom) => (
          <UnderScene from={460} headerEnd={HEADER.pushed} bottom={bottom}>
            <T variant="campHeading" align="center" accessibilityRole="header">Ownership cleared</T>
            <T variant="placeLine" tone="textSecondary" align="center" style={styles.resetBody}>You keep your discoveries, XP, level, coins, cosmetics and adventure history.</T>
            <Button label="See the new season" icon="flag" onPress={() => go("season")} style={styles.resetAction} />
          </UnderScene>
        )}
      </PlaceScreen>
    );
  const rulesTitle = section === "guilds" ? "Guild league rules" : section === "league" ? "League rules" : section === "local" || section === "national" ? "Scoreboard rules" : names.rules;
  // These rules are the app's own words, so they never wait for the server.
  const fixed = view === "rules" && rulesTitle !== names.rules;
  const body = fixed ? (
    section === "local" || section === "national" ? <StandingsRules /> : <LeagueRules guild={section === "guilds"} />
  ) : !data ? (
    <Waiting failed={data === null} reload={reload} />
  ) : view === "rules" ? (
    <Rules api={api} round={data.current} />
  ) : view === "history" ? (
    <History api={api} go={go} gear={active?.kind === "official" ? (active.number ?? undefined) : undefined} />
  ) : view === "gear" ? (
    <Gear number={Number(season) || active?.number || 1} name={active?.kind === "official" && (!season || Number(season) === active.number) ? active.name : undefined} />
  ) : id ? (
    <RoundPanel key={id + boardMode} api={api} id={id} page={view} go={go} mode={boardMode} />
  ) : (
    <T>Round unavailable</T>
  );
  return (
    <PushedScreen place="summit" title={view === "rules" ? rulesTitle : view === "board" ? (boardMode === "guild" ? "Guild scoreboard" : "Individual scoreboard") : names[view]}
      testID={"frontier-" + view} onBack={back}>
      {body}
    </PushedScreen>
  );
}
type Go = (page: Page, id?: string, season?: number, mode?: Board) => void;
function RoundPanel({
  api,
  id,
  page,
  go,
  mode,
  meta,
  links,
}: {
  api: Api;
  id: string;
  page: Page | "overview";
  go: Go;
  mode: Board;
  /** Overview only: "Beta preseason | Round 1 | 59m left". */
  meta?: ReactNode;
  /** Overview only: the season's links, continuing the race's rows. */
  links?: ReactNode;
}) {
  const router = useRouter();
  const board = mode;
  const set = (next: Board) => router.setParams({ mode: next });
  const { value, reload } = useRead(
    useCallback(async () => {
      const standings = await api.board(id, board);
      if (!standings) return null;
      if (standings.status !== "ok") return { standings, mine: null };
      const mine = await api.mine(id);
      return mine ? { standings, mine } : null;
    }, [api, id, board]),
  );
  if (!value) return <Waiting failed={value === null} reload={reload} />;
  const { standings, mine } = value;
  const round = standings.competition;
  if (!round || !mine || mine.status !== "ok")
    return (
      <Note
        heading="Round unavailable"
        body="This round may be cancelled or no longer accessible."
      />
    );
  const entries = places(standings.rows ?? []);
  const guild = mine.guild;
  const individual = board !== "guild";
  const released =
    round.status === "released" && mine.competition.status === "released";
  const crest = entries.find((row) => row.mine)?.emblem;
  const member = guild?.contributions?.find((m) => m.mine);
  if (page === "overview") {
    const leaders = entries.filter((entry) => entry.score > 0).slice(0, 3);
    // The viewer's guild below the top three still shows its place.
    const own = guild && !leaders.some((entry) => entry.mine) ? entries.find((entry) => entry.mine) : undefined;
    return (
      <>
        <View>
          <BlockHead title="Guild race" action="Scoreboard" onAction={() => go("board", id)} />
          {meta}
        </View>
        {leaders.length === 0 ? (
          <T variant="explanation" tone="textSecondary">No scores to show. Only confirmed, visible scores appear here.</T>
        ) : (
          <View style={styles.racers}>
            {leaders.map((entry, i) => (
              <RankRow key={entry.name} entry={entry} place={i + 1} note={entry.mine ? raceGap(entries) : null} />
            ))}
            {own ? <RankRow entry={own} place={own.rank ?? 0} /> : null}
          </View>
        )}
        <View style={styles.raceLinks}>
          <SummitRow rule icon="shield" title="Your contribution" value={member && !member.counted && member.points ? "Outside top 15" : undefined} onPress={() => go("members", id)} />
          <SummitRow rule icon="walk" title="Individual scoreboard" onPress={() => go("board", id, undefined, "walk")} />
          {links}
        </View>
      </>
    );
  }
  if (page === "members") {
    const counted = !member
      ? null
      : member.counted
        ? `Your ${pointWords(member.points)} count toward the guild total.`
        : member.points
          ? `Your ${pointWords(member.points)} are outside the top 15. You can still earn rewards.`
          : "You have no qualifying claims yet.";
    return (
      <>
        <T variant="setupStep" tone="textAccent" style={styles.kicker}>
          {`${round.season}   /   Round ${round.round}`.toUpperCase()}
        </T>
        {guild ? (
          <>
            <View style={styles.crest}>{crest ? <Emblem id={crest} width={81} label={guild.name} /> : null}</View>
            <MetaLine
              center
              variant="guildTotal"
              tone="textPrimary"
              ruleHeight={26}
              items={[guild.name, guild.rank ? points(guild.points ?? 0) : "Unranked · " + points(guild.points ?? 0)]}
              style={styles.guildTotal}
            />
            {counted ? (
              <View style={styles.countNotice}>
                <InfoNotice icon="shieldCheck" iconColor={color.success} text={counted} minHeight={65} />
              </View>
            ) : null}
            <View style={styles.contributions}>
              {(guild.contributions ?? []).map((m) => (
                <ContributionRow key={m.name} name={m.name} look={m.look} score={m.points} mine={m.mine} />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.countNotice}>
            <InfoNotice
              icon="shield"
              iconColor={color.textSecondary}
              minHeight={65}
              text={
                (mine.rostered ? "Roster access ended. " : "Playing individually. ") +
                "Only members who started the round with this guild see contributions. Individual scores still count."
              }
            />
          </View>
        )}
      </>
    );
  }
  if (page === "reward")
    return released ? (
      <Rewards mine={mine} go={go} />
    ) : (
      <T variant="explanation" tone="textSecondary">Rewards have not been released.</T>
    );
  const status = released
    ? { label: "Final", tone: "textSecondary" as const }
    : standings.inReview
      ? { label: "Under review", tone: "textAccent" as const }
      : { label: "Live", tone: "textSuccess" as const };
  const showHero = !individual && !released && !standings.inReview;
  return (
    <>
      <View style={styles.boardHead}>
        <MetaLine variant="blockHeading" tone="textPrimary" ruleHeight={18} items={[round.season, "Round " + round.round]} style={styles.grow} />
        <T variant="headNote" tone={status.tone}>
          {status.label}
        </T>
      </View>
      <View style={styles.boardChoices}>
        <Choices
          labels={["Guilds", "Individual"]}
          value={individual ? "Individual" : "Guilds"}
          change={(v) => set(v === "Guilds" ? "guild" : "walk")}
        />
      </View>
      {individual && (
        <View style={styles.modeChoices}>
          <Choices
            labels={["Walk", "Run", "Cycle"]}
            value={board[0].toUpperCase() + board.slice(1)}
            change={(v) => set(v.toLowerCase() as Board)}
          />
        </View>
      )}
      {standings.inReview && (
        <View style={styles.review}>
          <InfoNotice
            icon="timer"
            minHeight={65}
            text={
              "Rankings may change. Scoring is closed and rewards are on hold." +
              (round.releaseAt ? " Review ends " + date(round.releaseAt) + "." : "")
            }
          />
        </View>
      )}
      {released &&
        (mine.rewards.length ? (
          <View style={styles.reveal}>
            <Button label="Reveal rewards" icon="gift" onPress={() => go("reward", id)} />
          </View>
        ) : (
          <T variant="explanation" tone="textSecondary" style={styles.reveal}>
            No rewards for this round.
          </T>
        ))}
      {showHero && <SeasonHero style={styles.boardScene} />}
      <View style={showHero ? styles.heroRows : released ? styles.revealRows : styles.boardRows}>
        <Standings entries={entries} />
      </View>
      <View style={styles.boardLinks}>
        {individual ? (
          <FlatRow ruled height={56} icon="show" title="Ranking visibility" onPress={() => router.push("/frontier-visibility")} />
        ) : (
          <FlatRow ruled height={56} icon="shield" title="Your contribution" onPress={() => go("members", id)} />
        )}
        <View style={styles.boardRule}>
          <FlatRow ruled height={56} icon="rules" title="Competition rules" onPress={() => go("rules")} />
        </View>
      </View>
    </>
  );
}
function History({ api, go, gear }: { api: Api; go: Go; gear?: number }) {
  const place = usePlaceTheme()!;
  const [offset, set] = useState(0);
  const { value, reload } = useRead(
    useCallback(() => api.history(offset), [api, offset]),
  );
  if (!value) return <Waiting failed={value === null} reload={reload} />;
  return (
    <>
      {!value.rounds.length && (
        <Note
          heading={offset ? "End of history" : "No results yet"}
          body="Your released rounds appear here after review."
        />
      )}
      <View style={styles.historyRows}>
        {value.rounds.map((r: HistoryRound, index) => {
          const head = !r.beta && value.rounds[index - 1]?.seasonId !== r.seasonId;
          const last = !!r.rounds && r.round === r.rounds;
          return (
            <View key={r.id}>
              {head && (
                // The season's name opens its standings.
                <Tap
                  accessibilityRole="button"
                  accessibilityLabel={`${r.season}, season scoreboard`}
                  onPress={() => go("season", undefined, r.seasonId)}
                  style={[styles.seasonHead, index > 0 && styles.seasonHeadNext]}
                >
                  <T variant="prizeTitle" accessibilityRole="header" numberOfLines={1} style={styles.grow}>{r.season}</T>
                  {r.seasonNumber ? <T variant="peakKicker" tone="textAccent">{"Season " + r.seasonNumber}</T> : null}
                </Tap>
              )}
              <FlatRow
                ruled
                small
                height={65}
                ruleInset={38}
                rule={index < value.rounds.length - 1}
                leading={<Icon name={last ? "flag" : "award"} size={22} color={place.icon} />}
                title={r.beta ? r.season : "Round " + r.round}
                detail={[
                  r.beta ? "Beta" : "Official",
                  r.beta ? "Round " + r.round : r.guild?.name,
                  r.flagged ? "Under moderation" : null,
                ].filter(Boolean).join("  ·  ")}
                status={
                  r.coins
                    ? { label: r.coins.toLocaleString("en") + " coins", tone: "textSecondary" }
                    : last
                      ? { label: "Final", tone: "textAccent" }
                      : undefined
                }
                onPress={() => go("results", r.id)}
              />
            </View>
          );
        })}
      </View>
      {gear ? (
        <View style={styles.historyGear}>
          <SummitRow icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, gear)} />
        </View>
      ) : null}
      {offset > 0 && <Button variant="secondary" label="Newer" onPress={() => set(offset - 20)} />}
      {value.rounds.length === 20 && (
        <Button variant="secondary" label="Older" onPress={() => set(offset + 20)} />
      )}
    </>
  );
}
/** The season (design/places frontier 37): you on the peak, when ownership resets and what stays yours. */
function Season({ api, season, state, reload: again, go, onBack }: { api: Api; season?: number; state: CompetitionState | null | undefined; reload: () => void; go: Go; onBack: () => void }) {
  const { look } = useEconomy();
  const { value, reload } = useRead(useCallback(async () => (state ? api.season(season) : null), [api, season, state]));
  const failed = state === null || (!!state && value === null);
  const s = value?.season;
  const entries = (value?.standings ?? []).map((r) => ({ ...r, score: r.points }));
  const remaining = s?.endsAt && state ? s.endsAt - state.now : 0;
  const scored = entries.some((e) => e.score > 0);
  return (
    <PlaceScreen testID="frontier-season" place="summit" headerPlace="summitHeader" ground={summitGround} contentKey={s ? "season" : "none"}
      art={s ? peakArt(value?.final ? "night" : "sunset", HEADER.pushed, { look }) : failed ? podiumArt("clouds", HEADER.pushed) : peakArt("plain", HEADER.pushed)}
      header={<PlaceNavHeader title={names.season} onBack={onBack} />}>
      {(bottom) => (
        <UnderScene from={s || !failed ? 446 : 566} headerEnd={HEADER.pushed} bottom={bottom}>
          {!s ? (value ? <T align="center">Season unavailable</T> : <Waiting failed={failed} reload={state === null ? again : reload} />) : (
            <>
              <T variant="peakTitle" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{s.name}</T>
              {s.open ? (
                <T variant="placeLine" tone="textSecondary" align="center" style={styles.seasonState}>Beta preseason. There’s no scheduled reset. Beta rounds award coins only.</T>
              ) : remaining > 0 ? (
                <View style={styles.seasonState} accessible accessibilityLabel={"Ownership resets in " + resetText(remaining) + ", " + date(s.endsAt!)}>
                  <T variant="placeLine" tone="textSecondary" align="center">Ownership resets in</T>
                  <T variant="seasonCountdown" tone="textAccent" align="center">{resetText(remaining)}</T>
                </View>
              ) : (
                <T variant="placeLine" tone="textSecondary" align="center" style={styles.seasonState}>{value?.final ? "Final scoreboard" : "Season ended · Results in review"}</T>
              )}
              <T variant="stripTitle" align="center" accessibilityRole="header" style={styles.discovery}>Discovery stays</T>
              <T variant="stripLine" tone="textSecondary" align="center" style={styles.discoveryLine}>
                {"Ownership and scores start over.\nYour discoveries, XP, coins, cosmetics and adventure history carry over."}
              </T>
              {scored ? <View style={styles.seasonRows}><Standings entries={entries} /></View> : null}
              {value?.flagged && <T variant="explanation" tone="textSecondary" style={styles.seasonNote}>Results include a moderation decision.</T>}
              {value?.rewards?.length ? <View style={styles.seasonRows}><RewardRows rewards={value.rewards} /></View> : null}
              <View style={styles.seasonLinks}>
                {s.kind === "official" && <SummitRow rule icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, s.number!)} />}
                <SummitRow icon="history" title="Season history" onPress={() => go("history")} />
              </View>
            </>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}
const REWARD_NAMES: Record<string, string> = {
  board: "Best individual reward",
  season_coins: "Season champion",
  participation: "Participation",
};
/** "Guild placement | 2nd    +60 coins" (design/journeys F09), then any unlocked season gear. */
function RewardRows({
  rewards,
  guild,
}: {
  rewards: MyRound["rewards"];
  guild?: MyRound["guild"];
}) {
  const router = useRouter();
  const payouts = rewards.filter((r) => !r.item);
  const unlocks = rewards.flatMap((r) => (r.item ? [r.item] : []));
  return (
    <>
      {payouts.length > 0 && (
        <View>
          {payouts.map((r) => {
            const parts =
              r.kind === "guild"
                ? ["Guild placement", ...(guild?.rank ? [ordinal(guild.rank)] : [])]
                : [REWARD_NAMES[r.kind] ?? "Round reward"];
            const amount = "+" + r.coins.toLocaleString("en") + " coins";
            return (
              <View key={r.kind} style={styles.payout} accessible accessibilityLabel={[...parts, amount].join(", ")}>
                <MetaLine variant="rowValue" items={parts} style={styles.grow} />
                <T variant="cutoffValue" tone="textAccent">
                  {amount}
                </T>
              </View>
            );
          })}
        </View>
      )}
      {unlocks.length > 0 && (
        <View>
          {unlocks.map((id) => (
            <ArtRow
              key={id}
              art={itemIcon(id)}
              title={items[id.endsWith("cap") ? 0 : id.endsWith("pennant") ? 1 : 2]}
              detail="In your collection"
              onPress={() => router.push("/item/" + id)}
            />
          ))}
        </View>
      )}
    </>
  );
}
function Rewards({ mine, go }: { mine: MyRound; go: Go }) {
  const { look, refresh } = useEconomy();
  const still = useReduceMotion();
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );
  const worn = { ...look };
  for (const { item } of mine.rewards)
    if (item) worn[item.endsWith("pennant") ? "pack" : "head"] = item;
  return (
    <>
      <View style={styles.rewardStage}>
        <Stage look={worn} still={still} />
      </View>
      <Rise still={still} delay={320}>
        <T variant="roundRewards" align="center" style={styles.rewardsTitle}>
          Round rewards
        </T>
        <MetaLine center items={[mine.competition.season, "Round " + mine.competition.round]} style={styles.rewardsMeta} />
      </Rise>
      <View style={styles.payouts}>
        <RewardRows rewards={mine.rewards} guild={mine.guild} />
      </View>
      <View style={styles.rewardsAction}>
        <Button label="Season history" icon="history" onPress={() => go("history")} />
      </View>
    </>
  );
}
/** The full-width equipped scene (design/journeys F03, F09). */
function Stage({ look, still, cell, footInset }: { look: ReturnType<typeof useEconomy>["look"]; still: boolean; cell?: number; footInset?: number }) {
  const { backdrop } = useEconomy();
  return (
    <Rise still={still}>
      <SceneShowcase bleed look={look} backdrop={backdrop} still={still} cell={cell} footInset={footInset}>
        <Glints still={still} />
      </SceneShowcase>
    </Rise>
  );
}
const GEAR_RULES = [
  "Claim 10 qualifying places in each of two rounds.",
  "Claim 10 places for the same guild in each of two rounds. It must finish in the season’s top three.",
  "Claim 10 places for the season champion in each of two rounds.",
];
/** design/journeys F03: the three unlocks, one previewed on the character and on the map. */
function Gear({ number, name }: { number: number; name?: string }) {
  const { look, owned } = useEconomy();
  const [index, set] = useState(0);
  const still = useReduceMotion();
  const ids = ["cap", "pennant", "laurel"].map((k) => "s" + number + "_" + k);
  const preview = { ...look, [index === 1 ? "pack" : "head"]: ids[index] };
  return (
    <>
      <T variant="setupStep" tone="textAccent" style={styles.gearKicker}>
        {`${name ?? "Season " + number}   /   Preview`.toUpperCase()}
      </T>
      <View style={styles.gearStage}>
        <Stage key={index} look={preview} still={still} footInset={35} cell={6.5} />
      </View>
      <View style={styles.gearMap} accessible accessibilityLabel="On the map, preview only">
        <Image source={miniSprite(preview)} resizeMode="stretch" style={[styles.gearMini, { imageRendering: "pixelated" } as object]} />
        <MetaLine variant="rowValue" items={["On the map", "Preview only"]} />
      </View>
      <View style={styles.gearRows} accessibilityRole="radiogroup" accessibilityLabel="Seasonal gear">
        {items.map((label, i) => (
          <Tap
            key={label}
            accessibilityRole="radio"
            accessibilityLabel={label + (owned.has(ids[i]) ? ", owned" : "")}
            accessibilityHint={GEAR_RULES[i]}
            accessibilityState={{ checked: i === index }}
            aria-checked={i === index}
            onPress={() => set(i)}
            style={styles.gearRow}
          >
            <Image source={itemIcon(ids[i])} resizeMode="contain" style={[styles.gearArt, { imageRendering: "pixelated" } as object]} />
            <T variant="rowLabel" style={styles.grow}>
              {label}
            </T>
            {i === index ? <Icon name="check" size={22} color={color.accent} /> : null}
          </Tap>
        ))}
      </View>
    </>
  );
}
/** One rule under another (design/places frontier 40): 144 pt each at the usual text size, with a line between them. */
function RuleBlocks({ blocks }: { blocks: readonly { title: string; body: string }[] }) {
  const place = usePlaceTheme()!;
  return (
    <View style={styles.rules}>
      {blocks.map(({ title, body }, i) => (
        <View key={title} style={[styles.rule, i > 0 ? { borderTopWidth: 1, borderTopColor: place.separator } : styles.ruleFirst]}>
          <T variant="stripTitle" accessibilityRole="header">{title}</T>
          <T variant="ruleLine" tone="textSecondary" style={styles.ruleLine}>{body}</T>
        </View>
      ))}
    </View>
  );
}
function LeagueRules({ guild }: { guild: boolean }) {
  return (
    <RuleBlocks
        blocks={
          guild
            ? [
                { title: "Your roster", body: "The roster locks when the round begins. Player and guild ranks move independently." },
                {
                  title: "One territory per guild",
                  body: "The first guildmate to claim or renew each territory earns its point. The 15 highest contributions make up the guild total.",
                },
                { title: "After review", body: "Qualifying guilds at the top and bottom can move one tier. Other guilds stay put." },
                { title: "Next season", body: "After eight rounds, guilds start two ranks below their final rank. Bronze is the lowest rank." },
              ]
            : [
                { title: "How to qualify", body: "Claim 10 different territories in the country. Finish below 10 and you keep your rank." },
                {
                  title: "One territory, one point",
                  body: "Captures and confirmed renewals count once across all activities. The first to reach a tied score wins.",
                },
                { title: "Eight rounds per season", body: "Each round lasts 14 days. The top and bottom groups can move one rank after review." },
                {
                  title: "Next season",
                  body: "Start two ranks below your final rank, down to Bronze. Your best rank stays on record. There are no league rewards yet.",
                },
              ]
        }
    />
  );
}
/** How Local and National standings count. */
function StandingsRules() {
  return (
    <RuleBlocks
        blocks={[
          {
            title: "Where points count",
            body: "Each territory counts where you capture it. A first capture or renewal scores once per round across all activities.",
          },
          {
            title: "When you place",
            body: "Capture 10 cells in an area to get a place there. You can see everyone on the board before that.",
          },
          {
            title: "Passing a rival",
            body: "First to reach a tied score stays ahead. At 62 points, you need 5 more to pass a player on 66.",
          },
          {
            title: "After the round",
            body: "Rounds last 14 days. Places stay provisional for 24 hours of review. Only your own final result appears here.",
          },
        ]}
    />
  );
}

const DAY_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const dayWord = (days: number) => DAY_WORDS[days] ?? String(days);

/** A heading and its explanation, centred in the frame's text box (design/journeys F16 to F18). */
function RuleText({ title, body, box, gap, style }: { title?: string; body: string; box: number; gap?: number; style?: object }) {
  return (
    <View style={style}>
      {title ? (
        <T variant="blockHeading" accessibilityRole="header" style={styles.ruleTitle}>
          {title}
        </T>
      ) : null}
      <View style={[styles.ruleBody, { minHeight: box, marginTop: title ? gap : 0 }]}>
        <T variant="explanation" tone="textSecondary" style={styles.ruleLines}>
          {body}
        </T>
      </View>
    </View>
  );
}

/** design/journeys F16 to F18: the competition's scoring, schedule and rewards, from the server's rules. */
function Rules({ api, round }: { api: Api; round?: Round | null }) {
  const { value: r, reload } = useRead(useCallback(() => api.rules(), [api]));
  const [tab, set] = useState("Scoring");
  if (!r) return <Waiting failed={r === null} reload={reload} />;
  const s = r.scoring,
    w = r.rewards;
  const official = round?.seasonKind === "official";
  const weekday = r.rounds.startsAt.split(" ")[0] ?? "";
  return (
    <>
      <Choices labels={["Scoring", "Schedule", "Rewards"]} value={tab} change={set} />
      <View style={styles.rulesTabs} testID={`rules-${tab.toLowerCase()}`}>
        <T variant="setupStep" tone="textAccent" style={styles.rulesKicker}>
          {(round?.season ?? "Competition").toUpperCase()}
        </T>
        {tab === "Scoring" ? (
          <>
            <RuleText
              style={styles.scoreHow}
              title="How to score"
              gap={16}
              box={88}
              body="Close a loop on unowned or rival ground. Each place scores once per player and guild per round."
            />
            <View style={styles.scoreRows}>
              <FactRow label={`First ${s.fullPointCells} places`} value="1 point each" />
              <FactRow label={`After ${s.fullPointCells}`} value={`1 per ${s.cellsPerExtraPoint} places`} />
            </View>
            <RuleText
              style={styles.scoreGuild}
              title="Guild score"
              gap={10}
              box={64}
              body={`The ${s.countedMembers} highest contributions count. Losing land won’t take those points away.`}
            />
            <RuleText
              style={styles.scoreIndividual}
              title="Individual score"
              gap={11}
              box={67}
              body={`Your first claim sets the activity. Claim ${s.minimumCells} places in one mode to rank in that mode.`}
            />
          </>
        ) : tab === "Schedule" ? (
          <>
            <T variant="blockHeading" accessibilityRole="header" style={[styles.ruleTitle, styles.scheduleTitle]}>
              {dayWord(r.rounds.lengthDays)} days per round
            </T>
            <View style={styles.scheduleRows}>
              <FactRow label="Starts" value={r.rounds.startsAt.replace(weekday, weekday.slice(0, 3))} />
              <FactRow label="Scoring ends" value={r.rounds.lengthDays === 7 ? `Next ${weekday}` : `After ${r.rounds.lengthDays} days`} />
              <FactRow label="Review" value={`${r.reviewHours} hours`} />
            </View>
            <RuleText
              style={styles.scheduleSync}
              title="Sync before closing"
              gap={10}
              box={86}
              body="Only confirmed claims received before closing count. Switching guilds won’t transfer points."
            />
            <View style={styles.scheduleNotice}>
              <InfoNotice
                icon="calendar"
                iconColor={color.info}
                minHeight={83}
                text={
                  official
                    ? `Official seasons normally last ${r.rounds.officialSeasonRounds} weeks. Rosters lock at the start with at least ${s.minimumRoster} members.`
                    : "Beta rounds award coins only. There’s no scheduled ownership reset."
                }
              />
            </View>
          </>
        ) : (
          <>
            <RuleText
              style={styles.rewardsIntro}
              title="Weekly rewards"
              gap={15}
              box={69}
              body="Guild or participation coins combine with your best individual reward."
            />
            <View style={styles.rewardHead} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <T variant="setupStep" tone="textSecondary" style={styles.rewardPlace}>PLACE</T>
              <T variant="setupStep" tone="textSecondary" style={styles.rewardGuildHead}>GUILD</T>
              <T variant="setupStep" tone="textSecondary" align="right" style={styles.rewardBoardHead}>INDIVIDUAL</T>
            </View>
            <View style={styles.rewardRows}>
              {w.guildCoins.map((coins, i) => (
                <View
                  key={i}
                  style={styles.rewardRow}
                  accessible
                  accessibilityLabel={`${ordinal(i + 1)} place: guild ${coins} coins, individual ${w.boardCoins[i]} coins`}
                >
                  <T variant="rewardValue" style={styles.rewardPlace}>{ordinal(i + 1)}</T>
                  <T variant="rewardValue" tone="textAccent" style={styles.rewardGuild}>{coins}</T>
                  <T variant="rewardValue" tone="textAccent" align="right" style={styles.rewardBoard}>{w.boardCoins[i]}</T>
                  <View style={styles.rewardRule} />
                </View>
              ))}
            </View>
            <View style={styles.rewardParticipation}>
              <FactRow label="Participation" value={`${w.participationCoins} coins`} valueTone="textAccent" />
            </View>
            <RuleText
              style={styles.rewardsNote}
              box={71}
              body={`Claim ${s.minimumCells} qualifying places across activities for participation. Results follow review.`}
            />
            {official ? (
              <RuleText
                body={`A guild podium needs two scoring guilds. Qualify in ${w.seasonItemRounds} released rounds for gear. Qualifying champion members earn ${w.championCoins} coins.`}
                box={0}
              />
            ) : null}
          </>
        )}
      </View>
    </>
  );
}
export function Visibility() {
  const api = useApi(),
    router = useRouter();
  const { value, reload } = useRead(useCallback(() => api.visibility(), [api]));
  const { value: state } = useRead(useCallback(() => api.state(), [api]));
  const [busy, set] = useState(false),
    [error, fail] = useState(false);
  const beta = state?.season?.kind === "beta";
  return (
    <PushedScreen place="summit" title="Ranking visibility" testID="frontier-visibility" onBack={() => router.back()}>
      <T variant="setupStep" tone="textAccent" style={styles.visibilityKicker}>
        {((beta ? "Beta   /   " : "") + "Individual boards").toUpperCase()}
      </T>
      <T variant="blockHeading" accessibilityRole="header" style={styles.visibilityHead}>
        Friends and guildmates
      </T>
      <T variant="explanation" tone="textSecondary" style={styles.visibilityBody}>
        They can see your name and individual scores.
      </T>
      {value ? (
        <View style={styles.visibilitySwitch}>
          <SwitchRow
            testID="frontier-public-boards"
            title="Show on global boards"
            detail="Other players can see your rank"
            value={value.publicBoards}
            disabled={busy}
            onChange={async (next) => {
              set(true);
              const result = await api.setVisibility(next);
              set(false);
              fail(result?.publicBoards !== next);
              if (result) reload();
            }}
          />
        </View>
      ) : (
        <Waiting failed={value === null} reload={reload} />
      )}
      <View style={styles.visibilityNotice}>
        <InfoNotice icon="lock" iconColor={color.textPrimary} minHeight={82} text="Blocked players stay hidden. Your route and location stay private." />
      </View>
      {error && (
        <T variant="explanation" tone="textDanger">Couldn’t confirm the change. Try again.</T>
      )}
      <View style={styles.visibilityDone}>
        <Button label="Done" onPress={() => router.back()} />
      </View>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/journeys F16 to F18: the kicker 35 pt under the switch (less the screen's 10 pt gap), then each block
  // at its frame position.
  rulesTabs: { marginTop: 25 },
  rulesKicker: { paddingHorizontal: 2 },
  ruleTitle: { lineHeight: 29, paddingHorizontal: 2 },
  ruleBody: { justifyContent: "center", paddingHorizontal: 2 },
  ruleLines: { lineHeight: 18 },
  scoreHow: { marginTop: 24 },
  scoreRows: { marginTop: 18 },
  scoreGuild: { marginTop: 39 },
  scoreIndividual: { marginTop: 24 },
  scheduleTitle: { marginTop: 29 },
  scheduleRows: { marginTop: 30 },
  scheduleSync: { marginTop: 51 },
  scheduleNotice: { marginTop: 44 },
  rewardsIntro: { marginTop: 29 },
  rewardHead: { flexDirection: "row", alignItems: "center", marginTop: 46 },
  rewardPlace: { width: 126, paddingLeft: 3 },
  rewardGuildHead: { flex: 1, marginLeft: 2 },
  rewardBoardHead: { paddingRight: 4 },
  rewardRows: { marginTop: 20 },
  rewardRow: { flexDirection: "row", alignItems: "center", height: 55 },
  rewardGuild: { flex: 1, marginLeft: 3, lineHeight: 55 },
  rewardBoard: { paddingRight: 7, lineHeight: 55 },
  rewardRule: { position: "absolute", left: 0, right: 0, bottom: 1, height: 1, backgroundColor: placeThemes.summit.separator },
  rewardParticipation: { marginTop: 7 },
  rewardsNote: { marginTop: 28 },
  waiting: { gap: 12, paddingTop: 24 },
  note: { gap: 10 },
  grow: { flex: 1 },
  upcoming: { gap: 8 },
  raceMeta: { minHeight: 29, marginTop: 13 },
  racers: { marginTop: 6 },
  raceLinks: { marginTop: 10 },
  // design/journeys F05 to F07.
  boardHead: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 29, marginTop: 12 },
  boardChoices: { marginTop: 22, marginHorizontal: -2 },
  modeChoices: { marginTop: 4, marginHorizontal: -2 },
  review: { marginTop: 21 },
  reveal: { marginTop: 21 },
  boardScene: { marginTop: 19 },
  heroRows: { marginTop: 15 },
  revealRows: { marginTop: 34 },
  boardRows: { marginTop: 61 },
  boardLinks: { marginTop: "auto", paddingTop: 20, marginBottom: -6 },
  boardRule: { marginTop: 7 },
  // design/journeys F08.
  kicker: { marginTop: 23, paddingHorizontal: 2 },
  crest: { alignItems: "center", marginTop: 30 },
  guildTotal: { marginTop: 4 },
  countNotice: { marginTop: 25 },
  contributions: { marginTop: 24 },
  // design/journeys F04.
  seasonHeadNext: { marginTop: 24 },
  historyRows: { marginTop: -1 },
  historyGear: { marginTop: 13 },
  seasonHead: { minHeight: 28, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  // design/journeys F01.
  seasonState: { marginTop: 8 },
  discovery: { marginTop: 20 },
  discoveryLine: { marginTop: 6, marginHorizontal: 30 },
  seasonRows: { marginTop: 18 },
  seasonNote: { marginTop: 14 },
  seasonLinks: { marginTop: 22 },
  // design/journeys F02.
  resetBody: { marginTop: 18, marginHorizontal: 10 },
  resetAction: { marginTop: 32 },
  // design/journeys F03, F09: a full-width scene.
  gearKicker: { marginTop: 16, paddingHorizontal: 1 },
  gearStage: { marginTop: 17 },
  gearMap: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 4, paddingHorizontal: 2, minHeight: 52 },
  gearMini: { width: 42, height: 49 },
  gearRows: { marginTop: 18 },
  gearRow: { flexDirection: "row", alignItems: "center", gap: 18, height: 78, paddingLeft: 3, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: placeThemes.summit.separator },
  gearArt: { width: 53, height: 53 },
  rewardStage: { marginTop: 38 },
  rewardsTitle: { marginTop: 41 },
  rewardsMeta: { marginTop: 23, minHeight: 40 },
  payouts: { marginTop: 23 },
  payout: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 2, borderBottomWidth: 1, borderBottomColor: placeThemes.summit.separator },
  rewardsAction: { marginTop: "auto", marginBottom: 19 },
  rules: { marginTop: 0 },
  rule: { minHeight: 144, paddingTop: 20, paddingBottom: 16 },
  ruleFirst: { minHeight: 127, paddingTop: 3 },
  ruleLine: { marginTop: 11 },
  nextSeason: { marginTop: 22 },
  // design/journeys F10.
  visibilityKicker: { marginTop: 33, paddingHorizontal: 2 },
  visibilityHead: { marginTop: 36, paddingHorizontal: 2, lineHeight: 29 },
  visibilityBody: { marginTop: 27, paddingHorizontal: 2 },
  visibilitySwitch: { marginTop: 67 },
  visibilityNotice: { marginTop: 37 },
  visibilityDone: { marginTop: "auto" },
});
