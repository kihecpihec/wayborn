import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { Redirect, useFocusEffect, useLocalSearchParams, useNavigation, usePathname, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen, TabScreen } from "../navigation/TabScreen";
import { useEconomy } from "../economy/EconomyProvider";
import { miniSprite, itemIcon } from "../avatar/sprites";
import {
  AppText as T,
  ArtRow,
  BlockHead,
  Button,
  FlatRow,
  HeaderIconButton,
  Icon,
  InfoNotice,
  FactRow,
  MetaLine,
  Segmented,
  SwitchRow,
  TextBlocks,
  Appear,
  Tap,
  color,
  useReduceMotion,
} from "../ui";
import { competitionApi } from "./api";
import { countdownText, raceGap, roundPhase } from "./model";
import type { Board, Round, HistoryRound, BoardView, MyRound } from "./types";
import { Countdown, Glints, Rise, RankRow, ContributionRow, SeasonHero, center, points, type Entry } from "./pieces";
import { Emblem } from "../guild/parts";
import { items } from "./art";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { GuildContribution, LeaguePanel, leagueRead } from "../scoreboard/LeaguePanel";
import { LeagueLadder } from "../scoreboard/LeagueLadder";
import { StandingsPanel } from "../scoreboard/StandingsPanel";
import { CALM_PATHS } from "../navigation/tabs";
import { SectionTabs } from "../scoreboard/StandingsPieces";
import { scoreboardApi } from "../scoreboard/api";
import { ordinal } from "../scoreboard/model";

type Section = "local" | "national" | "league" | "guilds";
// Frontier review 01 to 04: Standings (Local / National) and Leagues (Individual / Guild), switched in place.
type Group = "standings" | "leagues";
const GROUPS: readonly { value: Group; label: string }[] = [
  { value: "standings", label: "Standings" },
  { value: "leagues", label: "Leagues" },
];
const SCOPES: Record<Group, readonly { value: Section; label: string }[]> = {
  standings: [
    { value: "local", label: "Local" },
    { value: "national", label: "National" },
  ],
  leagues: [
    { value: "league", label: "Individual" },
    { value: "guilds", label: "Guild" },
  ],
};
const groupOf = (section: Section): Group => (section === "local" || section === "national" ? "standings" : "leagues");
/** Local first once standings exist for the player's country; until then the guild race, as before (SCOREBOARD rule 2). */
/**
 * Whether geographic standings exist for this player. Local and National appear only when the server reports a supported
 * country; a backend without SCOREBOARD, or one that cannot be reached, keeps today's guild-only Frontier.
 */
function useStandingsAvailable(): boolean | undefined {
  const account = useAccountId();
  const [value, set] = useState<boolean | undefined>();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void scoreboardApi(account).settings().then((s) => live && set(!!s && s.supported.length > 0));
      return () => {
        live = false;
      };
    }, [account]),
  );
  return value;
}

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
  overview: "Frontier",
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
// Keep protected data scoped to the current request and discard late replies after navigation.
function useRead<T>(fetcher: () => Promise<T | null>) {
  const [value, set] = useState<T | null>();
  const [attempt, retry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      void fetcher().then(
        (data) => {
          if (live) set(data);
        },
        () => {
          if (live) set(null);
        },
      );
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- explicit refresh restarts the focused request
    }, [fetcher, attempt]),
  );
  const reload = useCallback(() => retry((n) => n + 1), []);
  return { value, reload };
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
/** The Frontier tab (design/places navigation 1): Standings and Leagues. */
export function FrontierScreen() {
  const navigation = useNavigation();
  const path = usePathname();
  const asked = useLocalSearchParams<{ section?: Section; area?: string }>();
  const [section, setSection] = useState(asked.section);
  const [area, setArea] = useState(asked.area);
  // Another screen can ask for a board once (the guild's league, a browsed municipality); the request is cleared when honoured.
  const request = asked.section ? `${asked.section} ${asked.area ?? ""}` : null;
  const [honoured, setHonoured] = useState(request);
  if (request !== honoured) {
    setHonoured(request);
    if (asked.section) {
      setSection(asked.section);
      setArea(asked.area);
    }
  }
  useEffect(() => {
    if (request) navigation.setParams({ section: undefined, area: undefined } as never);
  }, [request, navigation]);
  // A browsed municipality lasts until the player opens another tab; the tab then starts at home again.
  if (area && !asked.section && path !== "/frontier" && CALM_PATHS.includes(path)) setArea(undefined);
  return <Frontier view="overview" picked={section} pick={setSection} area={area} />;
}
/** Everything behind the tab: rules, history, a season, results. Pushed above the tabs. */
export function FrontierPage() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (!page || page === "overview" || !Object.hasOwn(names, page)) return <Redirect href="/frontier" />;
  return <Frontier view={page as Page} />;
}
const noPick = () => undefined;
function Frontier({ view, picked, pick = noPick, area }: { view: Page; picked?: Section; pick?: (section: Section) => void; area?: string }) {
  const { id, season, mode, section: sectionParam } = useLocalSearchParams<{
    id?: string;
    season?: string;
    mode?: Board;
    section?: Section;
  }>();
  const standings = useStandingsAvailable();
  const account = useAccountId();
  const playerLeague = useRead(useCallback(() => leagueRead(account, false), [account]));
  const guildLeague = useRead(useCallback(() => leagueRead(account, true), [account]));
  const hasLeague = !!playerLeague.value && playerLeague.value.status !== "disabled";
  const sections = [...SCOPES.standings, ...SCOPES.leagues].filter((s) => hasLeague || s.value !== "league");
  // The last scope of each group, so switching back keeps it.
  const [kept, keep] = useState<Partial<Record<Group, Section>>>({});
  const [refresh, setRefresh] = useState(0);
  const section: Section | undefined =
    standings === undefined
      ? undefined
      : !standings
        ? "guilds"
        : (picked && sections.some((s) => s.value === picked) ? picked : "local");
  const router = useRouter();
  const api = useApi();
  const go = (page: Page, round?: string, number?: number, mode?: Board) =>
    router.push({
      pathname: "/frontier/[page]",
      params: {
        page,
        ...(round && { id: round }),
        ...(number && { season: String(number) }),
        ...(mode && { mode }),
      },
    });
  const read = useRead(useCallback(() => api.state(), [api]));
  const data = read.value;
  const still = useReduceMotion();
  const current = data?.current;
  const latest = data?.latest;
  const upcoming = data?.upcoming ?? [];
  const active = data?.season;
  const round = current ?? upcoming[0];
  const countdown = round && data ? roundPhase(round, data.now) : null;
  const deadline = current?.endsAt ?? upcoming[0]?.startsAt ?? active?.endsAt;
  const reload = read.reload;
  const boundary = Math.min(
    deadline ?? Infinity,
    latest?.status === "final" ? (latest.releaseAt ?? Infinity) : Infinity,
  );
  useFocusEffect(
    useCallback(() => {
      if (!data || !Number.isFinite(boundary) || boundary <= data.now) return;
      const timer = setTimeout(
        reload,
        Math.min(2147483647, boundary - data.now + 500),
      );
      return () => clearTimeout(timer);
    }, [boundary, data, reload]),
  );
  const boardMode =
    mode && ["walk", "run", "cycle"].includes(mode) ? mode : "guild";
  const roundName = current
    ? "Round " + current.round + (current.rounds ? " of " + current.rounds : "")
    : upcoming.length
      ? "Upcoming"
      : "Between rounds";
  const meta = (
    <RaceMeta
      key={data?.now}
      items={[active?.name, roundName].filter((v): v is string => !!v)}
      duration={deadline && data ? (countdown?.msLeft ?? deadline - data.now) : undefined}
      before={countdown?.phase === "running" ? undefined : countdown?.phase === "upcoming" ? "Starts in " : "Reset in "}
      after={countdown?.phase === "running" ? " left" : undefined}
    />
  );
  // design/journeys 52: the season's links follow the race's own rows without a gap.
  const links = (
    <>
      {latest && (
        <FlatRow
          ruled
          height={56}
          icon="star"
          title={
            latest.status === "final"
              ? "Under review"
              : latest.status === "cancelled"
                ? "Round cancelled"
                : "Round results"
          }
          onPress={() => go("results", latest.id)}
        />
      )}
      <FlatRow ruled height={56} icon="gift" title="Rules and rewards" onPress={() => go("rules")} />
      <FlatRow ruled height={56} icon="history" title="Season history" onPress={() => go("history")} />
      {active?.kind === "official" && (
        <FlatRow ruled height={56} icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, active.number!)} />
      )}
    </>
  );
  const overview = (
    <>
      <Tap
        press="card"
        accessibilityRole="button"
        accessibilityLabel={active?.name ?? "Season"}
        accessibilityHint="Opens the season"
        onPress={() => go("season")}
        style={styles.overviewScene}
      >
        <SeasonHero />
      </Tap>
      {current ? (
        <RoundPanel key={current.id} api={api} id={current.id} page="overview" go={go} mode="guild" meta={meta} links={links} />
      ) : (
        <>
          <View style={styles.raceHead}>
            <BlockHead title="Guild race" />
            {meta}
          </View>
          <T variant="explanation" tone="textSecondary">
            {upcoming.length
              ? "Join a guild before the roster locks or compete individually."
              : "The next round hasn’t been scheduled yet."}
          </T>
          {upcoming.map((r) => (
            <View key={r.id} style={styles.upcoming}>
              <BlockHead title={title(r)} />
              <T variant="explanation" tone="textSecondary">Starts {date(r.startsAt)}</T>
              <Countdown seconds={Math.floor(roundPhase(r, data!.now).msLeft / 1000)} />
            </View>
          ))}
          <View>{links}</View>
        </>
      )}
    </>
  );
  function renderSection() {
    if (!section) return null;
    if (section === "local" || section === "national") {
      return <StandingsPanel key={section + (area ?? "") + refresh} scope={section} area={section === "local" ? area : undefined} onScope={pick} />;
    }
    const guild = section === "guilds";
    const league = guild ? guildLeague : playerLeague;
    if (!standings || league.value?.status === "disabled") return overview;
    if (!league.value) return <Waiting failed={league.value === null} reload={league.reload} />;
    return <LeaguePanel key={section} guild={guild} data={league.value} reload={league.reload} />;
  }
  const rulesTitle =
    sectionParam === "guilds" ? "Guild league rules" : sectionParam === "league" ? "League rules" : sectionParam === "local" || sectionParam === "national" ? "Standings rules" : names.rules;
  const boardTitle = boardMode === "guild" ? "Guild standings" : "Individual standings";
  const accessory = view === "leagues" ? (
          // F15/S24: the rules of the ladder shown.
          <HeaderIconButton icon="info" accessibilityLabel="Rules"
            onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: sectionParam === "guilds" ? "guilds" : "league" } })} />
        ) : view !== "overview" ? undefined : standings ? (
          // design/journeys S01: refresh and the rules of the open section, 55 pt apart.
          <View style={styles.headerActions}>
            <HeaderIconButton
              icon="retry"
              size={19}
              accessibilityLabel="Refresh Frontier"
              onPress={() => {
                read.reload();
                playerLeague.reload();
                guildLeague.reload();
                setRefresh((n) => n + 1);
              }}
            />
            <HeaderIconButton
              icon="info"
              size={21}
              accessibilityLabel="Rules"
              onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: section ?? "local" } })}
            />
          </View>
        ) : (
          // design/journeys 52: the guild race explains itself from the header.
          <HeaderIconButton icon="info" accessibilityLabel="Rules and rewards" onPress={() => go("rules")} />
        );
  const body = (
    <>
      {!data ? (
        <Waiting failed={data === null} reload={read.reload} />
      ) : view === "overview" ? (
        <>
          {standings && (
            <>
              <SectionTabs
                options={GROUPS}
                value={groupOf(section ?? "local")}
                onChange={(group) => {
                  const current = section ?? "local";
                  keep((k) => ({ ...k, [groupOf(current)]: current }));
                  pick(kept[group] ?? sections.find((s) => groupOf(s.value) === group)!.value);
                }}
              />
              {(() => {
                const scopes = sections.filter((s) => groupOf(s.value) === groupOf(section ?? "local"));
                return scopes.length > 1 ? (
                  <View style={styles.scopes}>
                    <Segmented
                      label={groupOf(section ?? "local") === "standings" ? "Standings area" : "League race"}
                      options={scopes}
                      value={section ?? "local"}
                      onChange={pick}
                    />
                  </View>
                ) : null;
              })()}
            </>
          )}
          {renderSection()}
        </>
      ) : view === "rules" ? (
        sectionParam === "guilds" || sectionParam === "league" ? (
          <LeagueRules guild={sectionParam === "guilds"} />
        ) : sectionParam === "local" || sectionParam === "national" ? (
          <StandingsRules />
        ) : (
          <Rules api={api} round={current} />
        )
      ) : view === "contribution" ? (
        guildLeague.value?.status === "ok" ? (
          <GuildContribution data={guildLeague.value} />
        ) : guildLeague.value ? (
          <T variant="explanation" tone="textSecondary" align="center">Your guild has no race this round.</T>
        ) : (
          <Waiting failed={guildLeague.value === null} reload={guildLeague.reload} />
        )
      ) : view === "leagues" ? (
        <LeagueLadder
          player={playerLeague.value}
          guild={guildLeague.value}
          initial={sectionParam === "guilds" ? "guild" : "player"}
        />
      ) : view === "history" ? (
        <History api={api} go={go} gear={active?.kind === "official" ? (active.number ?? undefined) : undefined} />
      ) : view === "gear" ? (
        <Gear number={Number(season) || active?.number || 1} name={active?.kind === "official" && (!season || Number(season) === active.number) ? active.name : undefined} />
      ) : view === "reset" ? (
        <>
          <SeasonHero night style={styles.resetScene} />
          <T variant="resultTitle" align="center" style={styles.resetTitle}>
            Ownership cleared
          </T>
          <T variant="explanation" tone="textSecondary" align="center" style={styles.resetBody}>
            You keep your discoveries, XP, level, coins, cosmetics and adventure history.
          </T>
          <View style={styles.resetAction}>
            <Button label="See the new season" icon="flag" onPress={() => go("season")} />
          </View>
        </>
      ) : view === "season" ? (
        <Season
          api={api}
          season={Number(season) || active?.id}
          now={data.now}
          go={go}
        />
      ) : id ? (
        <RoundPanel
          key={id + boardMode}
          api={api}
          id={id}
          page={view}
          go={go}
          mode={boardMode}
        />
      ) : (
        <T>Round unavailable</T>
      )}
      {view === "overview" && section === "guilds" && data?.nextSeason && (
        <Rise still={still}>
          <Note
            heading={data.nextSeason.name}
            body={"Starts " + date(data.nextSeason.startsAt)}
          />
        </Rise>
      )}
    </>
  );
  if (view === "overview") return <TabScreen title="Frontier" testID="frontier-overview" headerAccessory={accessory}>{body}</TabScreen>;
  return (
    <PushedScreen
      title={view === "rules" ? rulesTitle : view === "board" ? boardTitle : names[view]}
      testID={"frontier-" + view}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/frontier"))}
      wordmark={view === "contribution" || view === "leagues"}
      accessory={accessory}
    >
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
  page: Page;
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
        <View style={styles.raceHead}>
          <BlockHead title="Guild race" action="Standings" onAction={() => go("board", id)} />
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
          <FlatRow
            ruled
            height={56}
            icon="shield"
            title="Your contribution"
            status={member && !member.counted && member.points ? { label: "Outside top 15", tone: "textSecondary" } : undefined}
            onPress={() => go("members", id)}
          />
          <FlatRow ruled height={56} icon="walk" title="Individual standings" onPress={() => go("board", id, undefined, "walk")} />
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
  const [offset, set] = useState(0);
  const { value, reload } = useRead(
    useCallback(() => api.history(offset), [api, offset]),
  );
  if (!value) return <Waiting failed={value === null} reload={reload} />;
  return (
    <>
      <SeasonHero night style={styles.historyScene} />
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
                // design/journeys F04: the season's name opens its standings.
                <Tap
                  accessibilityRole="button"
                  accessibilityLabel={`${r.season}, season standings`}
                  onPress={() => go("season", undefined, r.seasonId)}
                  style={index ? styles.seasonHeadNext : styles.seasonHead}
                >
                  <BlockHead title={r.season} note={r.seasonNumber ? "Season " + r.seasonNumber : undefined} noteTone="textAccent" />
                </Tap>
              )}
              <FlatRow
                ruled
                small
                height={80}
                icon={last ? "flag" : "award"}
                iconSize={24}
                title={r.beta ? r.season : "Round " + r.round}
                detail={[
                  r.beta ? "Beta" : "Official",
                  r.beta ? "Round " + r.round : r.guild?.name,
                  r.flagged ? "Under moderation" : null,
                ].filter((part): part is string => !!part)}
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
          <FlatRow ruled height={56} icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, gear)} />
        </View>
      ) : null}
      {offset > 0 && <Button variant="secondary" label="Newer" onPress={() => set(offset - 20)} />}
      {value.rounds.length === 20 && (
        <Button variant="secondary" label="Older" onPress={() => set(offset + 20)} />
      )}
    </>
  );
}
function Season({
  api,
  season,
  now,
  go,
}: {
  api: Api;
  season?: number;
  now: number;
  go: Go;
}) {
  const { value, reload } = useRead(
    useCallback(() => api.season(season), [api, season]),
  );
  if (!value) return <Waiting failed={value === null} reload={reload} />;
  const s = value.season;
  if (!s) return <T>Season unavailable</T>;
  const entries = (value.standings ?? []).map((r) => ({
    ...r,
    score: r.points,
  }));
  const remaining = s.endsAt ? s.endsAt - now : 0;
  return (
    <>
      <SeasonHero night={value.final} style={styles.seasonScene} />
      <T variant="introTitle" align="center" style={styles.seasonName}>
        {s.name}
      </T>
      {s.open ? (
        <T variant="explanation" tone="textSecondary" align="center" style={styles.seasonState}>
          Beta preseason. There’s no scheduled reset. Beta rounds award coins only.
        </T>
      ) : remaining > 0 ? (
        <View style={styles.seasonState} accessible accessibilityLabel={"Ownership resets in " + resetText(remaining) + ", " + date(s.endsAt!)}>
          <T variant="explanation" tone="textSecondary" align="center" style={styles.resetLabel}>
            Ownership resets in
          </T>
          <T variant="seasonCountdown" tone="textAccent" align="center" style={styles.resetValue}>
            {resetText(remaining)}
          </T>
        </View>
      ) : (
        <T variant="explanation" tone="textSecondary" align="center" style={styles.seasonState}>
          {value.final ? "Final standings" : "Season ended · Results in review"}
        </T>
      )}
      <View style={styles.discovery}>
        <TextBlocks
          blocks={[
            {
              title: "Discovery stays",
              body: "Ownership and scores start over. Your discoveries, XP, coins, cosmetics and adventure history carry over.",
            },
          ]}
        />
      </View>
      {entries.some((e) => e.score > 0) && <Standings entries={entries} />}
      {value.flagged && <T variant="explanation" tone="textSecondary">Results include a moderation decision.</T>}
      {value.rewards?.length ? <RewardRows rewards={value.rewards} /> : null}
      <View style={styles.seasonLinks}>
        {s.kind === "official" && (
          <FlatRow ruled height={56} icon="shirt" title="Seasonal gear" onPress={() => go("gear", undefined, s.number!)} />
        )}
        <FlatRow ruled height={56} icon="history" title="Season history" onPress={() => go("history")} />
      </View>
    </>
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
function LeagueRules({ guild }: { guild: boolean }) {
  return (
    <View style={styles.rules}>
      <TextBlocks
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
    </View>
  );
}
/** design/journeys F12: how Local and National standings count. */
function StandingsRules() {
  return (
    <View style={styles.rules}>
      <TextBlocks
        blocks={[
          {
            title: "Where points count",
            body: "Each territory counts where you capture it. A first capture or renewal scores once per round across all activities.",
          },
          {
            title: "When you place",
            body: "Reach 10 points in a region. Places appear when at least five qualified players share their standings.",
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
    </View>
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
    <PushedScreen title="Ranking visibility" testID="frontier-visibility" onBack={() => router.back()}>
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
  headerActions: { flexDirection: "row", alignItems: "center", gap: 11, marginRight: -2.5 },
  // Frontier review 01 to 04: the 354 pt scope switch at 161, the section's content from 216.
  scopes: { marginTop: -1, marginBottom: 1, marginHorizontal: -2 },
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
  rewardRule: { position: "absolute", left: 0, right: 0, bottom: 1, height: 1, backgroundColor: color.separator },
  rewardParticipation: { marginTop: 7 },
  rewardsNote: { marginTop: 28 },
  waiting: { gap: 12, paddingTop: 24 },
  note: { gap: 10 },
  grow: { flex: 1 },
  upcoming: { gap: 8 },
  // design/journeys 52: the scene at 114, "Guild race" at 312, the facts at 350, the first place at 400.
  overviewScene: { marginTop: 3 },
  raceHead: { marginTop: 11, gap: 0 },
  raceMeta: { minHeight: 29, marginTop: 13 },
  racers: { marginTop: 6 },
  raceLinks: { marginTop: 2 },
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
  historyScene: { marginTop: 6 },
  historyRows: { marginTop: 93 },
  historyGear: { marginTop: 64 },
  seasonHead: { marginTop: -65, marginBottom: 35 },
  seasonHeadNext: { marginTop: 24, marginBottom: 14 },
  // design/journeys F01.
  seasonScene: { marginTop: 3 },
  seasonName: { marginTop: 24 },
  seasonState: { marginTop: 20 },
  resetLabel: { lineHeight: 34 },
  resetValue: { marginTop: 6 },
  discovery: { marginTop: 42 },
  seasonLinks: { marginTop: "auto", marginBottom: -19 },
  // design/journeys F02.
  resetScene: { marginTop: 55 },
  resetTitle: { marginTop: 62 },
  resetBody: { marginTop: 47, paddingHorizontal: 2, lineHeight: 18 },
  resetAction: { marginTop: "auto", marginBottom: 28 },
  // design/journeys F03, F09: a full-width scene.
  gearKicker: { marginTop: 16, paddingHorizontal: 1 },
  gearStage: { marginTop: 17 },
  gearMap: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 4, paddingHorizontal: 2, minHeight: 52 },
  gearMini: { width: 42, height: 49 },
  gearRows: { marginTop: 18 },
  gearRow: { flexDirection: "row", alignItems: "center", gap: 18, height: 78, paddingLeft: 3, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: color.separator },
  gearArt: { width: 53, height: 53 },
  rewardStage: { marginTop: 38 },
  rewardsTitle: { marginTop: 41 },
  rewardsMeta: { marginTop: 23, minHeight: 40 },
  payouts: { marginTop: 23 },
  payout: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 2, borderBottomWidth: 1, borderBottomColor: color.separator },
  rewardsAction: { marginTop: "auto", marginBottom: 19 },
  rules: { marginTop: 26 },
  // design/journeys F10.
  visibilityKicker: { marginTop: 33, paddingHorizontal: 2 },
  visibilityHead: { marginTop: 36, paddingHorizontal: 2, lineHeight: 29 },
  visibilityBody: { marginTop: 27, paddingHorizontal: 2 },
  visibilitySwitch: { marginTop: 67 },
  visibilityNotice: { marginTop: 37 },
  visibilityDone: { marginTop: "auto" },
});
