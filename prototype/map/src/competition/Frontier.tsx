import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { SheetFrame } from "../economy/SheetFrame";
import { useEconomy } from "../economy/EconomyProvider";
import { miniSprite, itemIcon } from "../avatar/sprites";
import {
  AppText as T,
  BlockHead,
  Button,
  Card,
  Capsule,
  CoinAmount,
  Coin,
  FlatRow,
  GlassRoundButton,
  ListGroup,
  ListRow,
  RaisedSurface,
  Rule,
  Segmented,
  color,
  radius,
  useReduceMotion,
} from "../ui";
import { competitionApi } from "./api";
import { countdownText, raceGap, roundPhase } from "./model";
import type { Board, Round, HistoryRound, BoardView, MyRound } from "./types";
import {
  Scene,
  Countdown,
  Podium,
  RankList,
  Sprite,
  LinkRow,
  Glints,
  Rise,
  row,
  center,
  points,
  type Entry,
} from "./pieces";
import { Emblem } from "../guild/parts";
import { items } from "./art";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { entryArt } from "../entry/EntryArt";
import { LeaguePanel, leagueRead } from "../scoreboard/LeaguePanel";
import { StandingsPanel } from "../scoreboard/StandingsPanel";
import { scoreboardApi } from "../scoreboard/api";

type Section = "local" | "national" | "league" | "guilds";
const SECTIONS: readonly { value: Section; label: string }[] = [
  { value: "local", label: "Local" },
  { value: "national", label: "National" },
  { value: "league", label: "League" },
  { value: "guilds", label: "Guilds" },
];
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
const modeName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
const title = (r: Round) =>
  r.season + " · Round " + r.round + (r.rounds ? " of " + r.rounds : "");
const names = {
  overview: "Frontier",
  board: "Frontier",
  members: "Contributions",
  rules: "Rules",
  history: "Season history",
  season: "Season",
  results: "Round results",
  reward: "Your rewards",
  gear: "Seasonal gear",
  reset: "Season change",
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
    <Card>
      <T variant="cardTitle">Frontier unavailable</T>
      <T>Check your connection and try again.</T>
      <Button label="Try again" onPress={reload} />
    </Card>
  ) : (
    <View style={[center, { padding: 40, gap: 12 }]}>
      <ActivityIndicator color={color.accent} />
      <T>Loading Frontier…</T>
    </View>
  );
}
function Note({ heading, body }: { heading: string; body: string }) {
  return (
    <Card>
      <T variant="cardTitle">{heading}</T>
      <T tone="textSecondary">{body}</T>
    </Card>
  );
}
function places(rows: NonNullable<BoardView["rows"]>): Entry[] {
  return rows.map((r) => ({ ...r, score: r.points }));
}
function Standings({
  entries,
  night = false,
  compact = false,
}: {
  entries: Entry[];
  night?: boolean;
  compact?: boolean;
}) {
  const still = useReduceMotion();
  const scored = entries.filter((e) => e.score > 0);
  if (!scored.length)
    return (
      <Note
        heading="No scores to show"
        body="Only confirmed, visible scores appear here."
      />
    );
  if (
    compact ||
    scored.length < 3 ||
    scored.slice(0, 4).some((e, i) => e.rank !== i + 1)
  )
    return <RankList entries={scored} />;
  return (
    <>
      <Podium entries={scored} still={still} night={night} />
      {scored.length > 3 && <RankList entries={scored.slice(3)} offset={3} />}
    </>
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
/** The two labels over the season art: release status and time. */
function Pill({ label, tone = "textPrimary" }: { label: string; tone?: "textPrimary" | "textAccent" }) {
  return (
    <View style={styles.pill}>
      <T variant="linkSmall" tone={tone}>{label}</T>
    </View>
  );
}
function Deadline({ duration, before, after }: { duration: number; before?: string; after?: string }) {
  const [start] = useState(Date.now);
  const [left, update] = useState(duration);
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(
        () => update(duration - (Date.now() - start)),
        10000,
      );
      return () => clearInterval(timer);
    }, [duration, start]),
  );
  return (
    <Pill
      label={
        left <= 0
          ? "Updating"
          : (before ?? "") + (left < 60000 ? "<1m" : countdownText(left)) + (after ?? "")
      }
    />
  );
}

export function FrontierScreen() {
  const { page, id, season, mode, section: sectionParam, area } = useLocalSearchParams<{
    page?: Page;
    id?: string;
    season?: string;
    mode?: Board;
    section?: Section;
    area?: string;
  }>();
  const standings = useStandingsAvailable();
  const account = useAccountId();
  const playerLeague = useRead(useCallback(() => leagueRead(account, false), [account]));
  const guildLeague = useRead(useCallback(() => leagueRead(account, true), [account]));
  const hasLeague = !!playerLeague.value && playerLeague.value.status !== "disabled";
  const sections = hasLeague ? SECTIONS : SECTIONS.filter(s => s.value !== "league");
  const [picked, pick] = useState<Section | undefined>();
  const section: Section | undefined =
    standings === undefined
      ? undefined
      : !standings
        ? "guilds"
        : (picked ?? (sectionParam && sections.some((s) => s.value === sectionParam) ? sectionParam : "local"));
  const view = page && Object.hasOwn(names, page) ? page : "overview";
  const router = useRouter();
  const api = useApi();
  const go = (page: Page, round?: string, number?: number, mode?: Board) =>
    router.push({
      pathname: "/frontier",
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
  const seasonLine = [active?.name, roundName].filter(Boolean).join("  ·  ");
  const overview = (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={active?.name ?? "Season"} onPress={() => go("season")} style={[styles.scene, styles.overviewScene]}>
        <Image source={entryArt.mountains} resizeMode="cover" style={[styles.sceneArt, { imageRendering: "pixelated" } as object]} />
        <View style={styles.pills}>
          <Pill tone="textAccent" label={active?.kind === "official" ? "Official" : "Beta"} />
          {deadline && data ? (
            <Deadline
              key={data.now}
              duration={countdown?.msLeft ?? deadline - data.now}
              before={countdown?.phase === "running" ? undefined : countdown?.phase === "upcoming" ? "Starts in " : "Reset in "}
              after={countdown?.phase === "running" ? " left" : undefined}
            />
          ) : null}
        </View>
      </Pressable>
      {current ? (
        <RoundPanel
          key={current.id}
          api={api}
          id={current.id}
          page="overview"
          go={go}
          mode="guild"
          season={seasonLine}
        />
      ) : (
        <>
          <BlockHead title="Guild race" />
          <T variant="rowValue" tone="textSecondary">{seasonLine}</T>
          <Note
            heading={upcoming.length ? "Get ready" : "No active round"}
            body={
              upcoming.length
                ? "Join a guild before the roster locks or compete individually."
                : "The next round hasn’t been scheduled yet."
            }
          />
        </>
      )}
      {upcoming.map((r) => (
        <View key={r.id} style={styles.upcoming}>
          <BlockHead title={title(r)} />
          <T variant="rowValue" tone="textSecondary">Starts {date(r.startsAt)}</T>
          <Countdown
            seconds={Math.floor(roundPhase(r, data!.now).msLeft / 1000)}
          />
        </View>
      ))}
      <View style={current ? styles.moreLinks : undefined}>
        {latest && (
          <FlatRow
            icon="star"
            title={
              latest.status === "final"
                ? "Under review"
                : latest.status === "cancelled"
                  ? "Round cancelled"
                  : "Round results"
            }
            detail={title(latest)}
            height={54}
            onPress={() => go("results", latest.id)}
          />
        )}
        <FlatRow icon="gift" title="Rules and rewards" height={54} onPress={() => go("rules")} />
        <FlatRow icon="history" title="Season history" height={54} onPress={() => go("history")} />
        {active?.kind === "official" && (
          <FlatRow
            leading={
              <Image
                source={itemIcon("s" + active.number + "_cap")}
                resizeMode="contain"
                style={styles.gear}
              />
            }
            title="Seasonal gear"
            detail="Preview the three unlocks"
            onPress={() => go("gear", undefined, active.number!)}
          />
        )}
      </View>
    </>
  );
  function renderSection() {
    if (!section) return null;
    if (section === "local" || section === "national") {
      return <StandingsPanel key={section + (area ?? "")} scope={section} area={section === "local" ? area : undefined} />;
    }
    const guild = section === "guilds";
    const league = guild ? guildLeague : playerLeague;
    if (!standings || league.value?.status === "disabled") return overview;
    if (!league.value) return <Waiting failed={league.value === null} reload={league.reload} />;
    return <LeaguePanel key={section} guild={guild} data={league.value} reload={league.reload} />;
  }
  return (
    <PushedScreen
      title={names[view]}
      testID={"frontier-" + view}
      onBack={() => router.back()}
      accessory={
        <GlassRoundButton
          icon="retry"
          accessibilityLabel="Refresh Frontier"
          onPress={() => {
            read.reload();
            playerLeague.reload();
            guildLeague.reload();
          }}
        />
      }
    >
      {!data ? (
        <Waiting failed={data === null} reload={read.reload} />
      ) : view === "overview" ? (
        <>
          {standings && <Segmented label="Frontier sections" options={sections} value={section ?? "local"} onChange={pick} />}
          {renderSection()}
        </>
      ) : view === "rules" ? (
        sectionParam === "guilds" || sectionParam === "league" ? (
          <LeagueRules guild={sectionParam === "guilds"} />
        ) : (
          <Rules api={api} round={current} />
        )
      ) : view === "history" ? (
        <History api={api} go={go} />
      ) : view === "gear" ? (
        <Gear number={Number(season) || active?.number || 1} />
      ) : view === "reset" ? (
        <>
          <Scene night height={190} />
          <Note
            heading="Ownership cleared"
            body="Your discoveries, XP, level, coins, cosmetics and adventure history stay with you."
          />
          <Button label="See the new season" onPress={() => go("season")} />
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
  season,
}: {
  api: Api;
  id: string;
  page: Page;
  go: Go;
  mode: Board;
  /** Overview only: "Preseason · Round 1". */
  season?: string;
}) {
  const router = useRouter();
  const board = mode;
  const { value: visibility } = useRead(
    useCallback(
      () => (mode === "guild" ? Promise.resolve(null) : api.visibility()),
      [api, mode],
    ),
  );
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
  const contribution = (
    <RaisedSurface>
      <LinkRow
        title="Your contribution"
        leading={
          member?.look ? (
            <Sprite entry={{ ...member, score: member.points }} size={40} />
          ) : undefined
        }
        icon="shield"
        detail={
          member?.counted
            ? points(member.points) + " counted for " + guild?.name
            : member?.points
              ? points(member.points) + " · Outside the top 15"
              : member
                ? "No qualifying claims yet"
                : "Individual · " + mine.mine.cells + " places claimed"
        }
        onPress={() => go("members", id)}
      />
    </RaisedSurface>
  );
  if (page === "overview") {
    const leaders = entries.filter((entry) => entry.score > 0).slice(0, 3);
    // The viewer's guild below the top three still shows its place.
    const outside = guild && !leaders.some((entry) => entry.mine);
    return (
      <>
        <View style={styles.raceHead}>
          <BlockHead large title="Guild race" action="Standings" onAction={() => go("board", id)} />
          <T variant="rowDetail" tone="textSecondary">{season}</T>
        </View>
        {leaders.length === 0 ? (
          <T tone="textSecondary">No scores to show. Only confirmed, visible scores appear here.</T>
        ) : (
          <View style={styles.racers}>
            {leaders.map((entry) => <RaceRow key={entry.name} entry={entry} note={entry.mine ? raceGap(entries) : null} />)}
          </View>
        )}
        {outside ? (
          <T align="center" tone="textSecondary">
            {guild.name} · {guild.rank ? "#" + guild.rank : "Unranked"} ·{" "}
            {points(guild.points ?? 0)}
          </T>
        ) : null}
        <Rule style={styles.raceRule} />
        <View>
          <FlatRow
            icon="shield"
            title="Your contribution"
            detail={member && !member.counted && member.points ? "Outside the top 15" : undefined}
            height={54}
            onPress={() => go("members", id)}
          />
          <FlatRow icon="walk" title="Individual standings" height={54} onPress={() => go("board", id, undefined, "walk")} />
        </View>
      </>
    );
  }
  if (page === "members")
    return (
      <>
        <T variant="goalLevel">{title(round)}</T>
        {guild ? (
          <>
            <Card style={{ gap: 14 }}>
              <View style={row}>
                {crest && <Emblem id={crest} width={52} label={guild.name} />}
                <View style={{ flex: 1 }}>
                  <T variant="goalLevel">{guild.name}</T>
                  <T tone="textSecondary">
                    {guild.rank ? "Rank #" + guild.rank : "Unranked"}
                  </T>
                </View>
                <T variant="goalLevel" tone="textAccent">
                  {points(guild.points ?? 0)}
                </T>
              </View>
              {member && (
                <View
                  style={[
                    row,
                    {
                      borderTopWidth: 1,
                      borderColor: color.strokeGlass,
                      paddingTop: 12,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <T variant="cardTitle">Your contribution</T>
                    <T tone="textSecondary">
                      {member.counted
                        ? "Counted toward the guild total"
                        : member.points
                          ? "Outside the top 15"
                          : "No qualifying claims yet"}
                    </T>
                  </View>
                  <T variant="goalLevel" tone="textSuccess">
                    {points(member.points)}
                  </T>
                </View>
              )}
            </Card>
            <T variant="caption" tone="textSecondary">
              Roster locked {date(round.startsAt)}. Your points stay with your
              starting guild.
            </T>
            <T variant="goalLevel">Member contributions</T>
            <RankList
              entries={(guild.contributions ?? []).map((m) => ({
                name: m.name,
                score: m.points,
                look: m.look,
                mine: m.mine,
                detail:
                  (Object.entries(m.modes)
                    .map(([k, v]) => modeName(k) + " · " + v)
                    .join(" · ") || "No claims yet") +
                  (m.counted || !m.points ? "" : " · Outside top 15"),
              }))}
            />
            <T variant="caption" tone="textSecondary">
              The top 15 scores count. Other members can still earn rewards.
            </T>
          </>
        ) : (
          <Note
            heading={
              mine.rostered ? "Roster access ended" : "Playing individually"
            }
            body="Only current members who started the round with this guild can see contributions. Individual scores still count."
          />
        )}
        <T variant="goalLevel">Your activity</T>
        <ListGroup>
          {Object.entries(mine.mine.boards).map(([k, v]) => (
            <ListRow
              key={k}
              label={
                modeName(k) +
                " · " +
                v.cells +
                (v.cells === 1 ? " place" : " places")
              }
              value={points(v.points)}
            />
          ))}
        </ListGroup>
        {Object.keys(mine.mine.boards).length !== 1 && (
          <T>{mine.mine.cells} qualifying places</T>
        )}
        <ListGroup>
          <ListRow
            label="How scoring works"
            icon="info"
            onPress={() => go("rules")}
          />
        </ListGroup>
      </>
    );
  if (page === "reward")
    return released ? (
      <Rewards mine={mine} go={go} />
    ) : (
      <T>Rewards have not been released.</T>
    );
  return (
    <>
      <View style={[row, { justifyContent: "space-between" }]}>
        <T style={{ flex: 1 }} variant="status">
          {title(round)}
        </T>
        <Capsule
          label={
            released ? "Final" : standings.inReview ? "Under review" : "Live"
          }
          icon="flag"
        />
      </View>
      <Choices
        labels={["Guilds", "Individual"]}
        value={individual ? "Individual" : "Guilds"}
        change={(v) => set(v === "Guilds" ? "guild" : "walk")}
      />
      {individual && (
        <Choices
          labels={["Walk", "Run", "Cycle"]}
          value={board[0].toUpperCase() + board.slice(1)}
          change={(v) => set(v.toLowerCase() as Board)}
        />
      )}
      {standings.inReview && (
        <Card style={{ gap: 4 }}>
          <T variant="cardTitle" tone="textAccent">
            Rankings may change
          </T>
          <T tone="textSecondary">Scoring is closed. Rewards are on hold.</T>
          {round.releaseAt && (
            <T variant="rowLabel">Review ends · {date(round.releaseAt)}</T>
          )}
        </Card>
      )}
      {released &&
        (mine.rewards.length ? (
          <Button label="Reveal rewards" onPress={() => go("reward", id)} />
        ) : (
          <T>No rewards for this round.</T>
        ))}
      <Standings entries={entries} night={round.status !== "active"} />
      {standings.myRank && (
        <T align="center" tone="textSuccess">
          {individual ? "Your rank" : "Your guild"} · #{standings.myRank}
        </T>
      )}
      {individual ? (
        <RaisedSurface>
          <LinkRow
            icon="show"
            title="Who can see your ranking"
            detail={
              visibility?.publicBoards === true
                ? "Global"
                : visibility
                  ? "Friends & guild"
                  : undefined
            }
            onPress={() => router.push("/frontier-visibility")}
          />
        </RaisedSurface>
      ) : (
        contribution
      )}
      <Button
        variant="secondary"
        label="Competition rules"
        onPress={() => go("rules")}
      />
    </>
  );
}
/** One guild in the race: emblem, name and points; the viewer's in green. */
function RaceRow({ entry, note }: { entry: Entry; note: string | null }) {
  // The gap to the guild above is read out; the figures already show it.
  const label = [entry.rank ? "#" + entry.rank : null, entry.name, entry.mine ? "you" : null, points(entry.score), note].filter(Boolean).join(", ");
  return (
    <View style={styles.race} accessible accessibilityLabel={label}>
      <View style={styles.raceArt}>
        <Sprite entry={entry} size={38} />
      </View>
      <T variant="pairValue" style={styles.grow}>
        {entry.name}
        {entry.mine ? "  ·  You" : ""}
      </T>
      <T variant="pairValue" tone={entry.mine ? "textSuccess" : "textPrimary"}>{points(entry.score)}</T>
    </View>
  );
}
function History({ api, go }: { api: Api; go: Go }) {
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
      {value.rounds.map((r: HistoryRound, index) => (
        <RaisedSurface key={r.id}>
          {value.rounds[index - 1]?.seasonId !== r.seasonId && (
            <ListRow
              label="View season standings"
              value={r.season}
              onPress={() => go("season", undefined, r.seasonId)}
            />
          )}
          <LinkRow
            title={`Round ${r.round}`}
            detail={[
              r.beta ? "Beta" : "Official",
              r.guild?.name,
              r.flagged ? "Under moderation" : null,
              ...r.boards.map((b) => modeName(b.board) + " #" + b.rank),
            ]
              .filter(Boolean)
              .join(" · ")}
            extra={<CoinAmount amount={r.coins} />}
            onPress={() => go("results", r.id)}
          />
        </RaisedSurface>
      ))}
      {offset > 0 && <Button label="Newer" onPress={() => set(offset - 20)} />}
      {value.rounds.length === 20 && (
        <Button label="Older" onPress={() => set(offset + 20)} />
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
  const remaining = s.endsAt ? Math.floor((s.endsAt - now) / 1000) : 0;
  return (
    <>
      <Scene height={175} night={value.final} />
      <T variant="profileName">{s.name}</T>
      {s.open ? (
        <Note
          heading="Beta preseason"
          body="There’s no scheduled reset. Beta rounds award coins only."
        />
      ) : remaining > 0 ? (
        <Card>
          <T align="center">Ownership resets in</T>
          <Countdown seconds={remaining} />
          <T align="center">{date(s.endsAt!)}</T>
        </Card>
      ) : (
        <T>
          {value.final ? "Final standings" : "Season ended · Results in review"}
        </T>
      )}
      <Note
        heading="Discovery stays"
        body="Ownership and competition scores start over. Your discoveries, XP, coins, cosmetics and history carry over."
      />
      <Standings entries={entries} night={value.final} />
      {value.flagged && <T>Results include a moderation decision.</T>}
      {value.rewards?.length ? <RewardRows rewards={value.rewards} /> : null}
      {s.kind === "official" && (
        <Button
          label="Seasonal gear"
          onPress={() => go("gear", undefined, s.number!)}
        />
      )}
      <Button
        variant="secondary"
        label="Season history"
        onPress={() => go("history")}
      />
    </>
  );
}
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
        <ListGroup>
          {payouts.map((r) => (
            <ListRow
              key={r.kind}
              icon={
                r.kind === "guild"
                  ? "shield"
                  : r.kind === "board"
                    ? "flag"
                    : "star"
              }
              label={
                r.kind === "guild"
                  ? guild?.rank
                    ? guild.name + " · #" + guild.rank
                    : "Guild reward"
                  : r.kind === "board"
                    ? "Best individual reward"
                    : r.kind === "season_coins"
                      ? "Season champion"
                      : "Participation"
              }
              value={"+" + r.coins + " coins"}
            />
          ))}
        </ListGroup>
      )}
      {unlocks.length > 0 && (
        <>
          <T variant="goalLevel">Season unlocks</T>
          <ListGroup>
            {unlocks.map((id) => (
              <LinkRow
                key={id}
                title={
                  items[id.endsWith("cap") ? 0 : id.endsWith("pennant") ? 1 : 2]
                }
                detail="In your collection"
                leading={
                  <Image
                    source={itemIcon(id)}
                    resizeMode="contain"
                    style={{ width: 48, height: 44 }}
                  />
                }
                onPress={() => router.push("/item/" + id)}
              />
            ))}
          </ListGroup>
        </>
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
  const total = mine.rewards.reduce((n, r) => n + r.coins, 0);
  const worn = { ...look };
  for (const { item } of mine.rewards)
    if (item) worn[item.endsWith("pennant") ? "pack" : "head"] = item;
  return (
    <>
      {mine.competition.seasonKind === "beta" && (
        <T variant="overline">Beta preseason</T>
      )}
      <T variant="sectionHeader" tone="textSecondary" align="center">
        {title(mine.competition)}
      </T>
      <Stage look={worn} still={still} />
      <Rise still={still} delay={320}>
        <View style={center}>
          <T variant="overline" tone="textSuccess">
            {mine.rewards.some((reward) => reward.item)
              ? total
                ? "Added to your wallet and collection"
                : "Added to your collection"
              : "Added to your wallet"}
          </T>
          {total > 0 && (
            <View style={row}>
              <Coin size={36} />
              <T variant="totalReward" tone="textAccent">
                {"+" + total.toLocaleString("en") + " coins"}
              </T>
            </View>
          )}
        </View>
      </Rise>
      <RewardRows rewards={mine.rewards} guild={mine.guild} />
      <Button label="Season history" onPress={() => go("history")} />
    </>
  );
}
function Stage({
  look,
  still,
}: {
  look: ReturnType<typeof useEconomy>["look"];
  still: boolean;
}) {
  const { backdrop } = useEconomy();
  return (
    <Rise still={still}>
      <CharacterShowcase look={look} backdrop={backdrop} height={260} footInset={34} cell={190 / 26} still={still}>
        <Glints still={still} />
      </CharacterShowcase>
    </Rise>
  );
}
function Gear({ number }: { number: number }) {
  const { look, owned } = useEconomy();
  const [index, set] = useState(0);
  const still = useReduceMotion();
  const ids = ["cap", "pennant", "laurel"].map((k) => "s" + number + "_" + k);
  const preview = { ...look, [index === 1 ? "pack" : "head"]: ids[index] };
  const router = useRouter();
  return (
    <>
      <T variant="overline" tone="textAccent">
        Season {number} · Exclusive
      </T>
      <Stage key={index} look={preview} still={still} />
      <View style={row}>
        <Image source={miniSprite(preview)} style={{ width: 33, height: 38 }} />
        <T>On the map · Preview only</T>
      </View>
      <ListGroup>
        {items.map((name, i) => (
          <LinkRow
            key={name}
            title={name}
            leading={
              <Image
                source={itemIcon(ids[i])}
                resizeMode="contain"
                style={{ width: 48, height: 44 }}
              />
            }
            detail={owned.has(ids[i]) ? "Owned" : i === 1 ? "Pack" : "Headwear"}
            onPress={() => set(i)}
          />
        ))}
      </ListGroup>
      <Note
        heading={items[index]}
        body={
          [
            "Claim 10 qualifying places in each of two rounds.",
            "Claim 10 places for the same guild in each of two rounds. It must finish in the season’s top three.",
            "Claim 10 places for the season champion in each of two rounds.",
          ][index]
        }
      />
      {index > 0 && (
        <T variant="caption" tone="textSecondary">
          At least two guilds must score in the season.
        </T>
      )}
      {owned.has(ids[index]) && (
        <Button
          label="View in collection"
          onPress={() => router.push("/item/" + ids[index])}
        />
      )}
    </>
  );
}
function LeagueRules({ guild }: { guild: boolean }) {
  return (
    <>
      <Note
        heading={guild ? "Guild scoring" : "How to qualify"}
        body={
          guild
            ? "The top 15 contributions on your round roster count. Each territory goes to the first guildmate to claim or renew it."
            : "Claim 10 different territories in the country to qualify. If you finish below 10, you keep your rank for the round."
        }
      />
      <Note
        heading="One territory, one point"
        body="Captures and confirmed renewals count once across all activities each round. In a tie, whoever reached the score first wins."
      />
      <Note
        heading="Eight rounds per season"
        body="Each round starts on Monday at 00:00 UTC and lasts 14 days. After review, the top and bottom groups can move one rank."
      />
      <Note
        heading="Next season"
        body="Start two ranks below your final reviewed rank, down to Bronze. Your best rank stays on record. No league rewards are available yet."
      />
    </>
  );
}

function Rules({ api, round }: { api: Api; round?: Round | null }) {
  const { value: r, reload } = useRead(useCallback(() => api.rules(), [api]));
  const [tab, set] = useState("Scoring");
  const [expanded, expand] = useState(false);
  if (!r) return <Waiting failed={r === null} reload={reload} />;
  const s = r.scoring,
    w = r.rewards;
  return (
    <>
      <Choices
        labels={["Scoring", "Schedule", "Rewards"]}
        value={tab}
        change={set}
      />
      {tab === "Scoring" ? (
        <>
          <Note
            heading="How to score"
            body="Close a loop on unowned or rival ground. Each place scores once per player and guild per round. Guildmates keep their ground."
          />
          <ListGroup>
            <ListRow
              label={`First ${s.fullPointCells} places`}
              value="1 point each"
            />
            <ListRow
              label="After that"
              value={`1 point per ${s.cellsPerExtraPoint} places`}
            />
          </ListGroup>
          <T>
            Example · {s.fullPointCells + 12 * s.cellsPerExtraPoint} places earn{" "}
            {s.fullPointCells + 12} points.
          </T>
          <Note
            heading="Guild score"
            body={`Your guild’s ${s.countedMembers} highest member scores count. Losing land or switching guilds won’t move those points.`}
          />
          <Note
            heading="Individual score"
            body={`Your first claim sets the activity. Claim ${s.minimumCells} places in one activity to rank in Walk, Run or Cycle.`}
          />
          <ListGroup>
            <ListRow
              label="Ties and visibility"
              value={expanded ? "Hide" : "Show"}
              onPress={() => expand(!expanded)}
            />
          </ListGroup>
          {expanded && (
            <>
              <Note heading="Ties" body={r.ties} />
              <T>{r.visibility}</T>
            </>
          )}
        </>
      ) : tab === "Schedule" ? (
        <>
          {round && (
            <ListGroup>
              <ListRow label="Starts" value={date(round.startsAt)} />
              <ListRow label="Scoring ends" value={date(round.endsAt)} />
              {round.releaseAt && (
                <ListRow label="Review ends" value={date(round.releaseAt)} />
              )}
            </ListGroup>
          )}
          <Note
            heading={r.rounds.startsAt}
            body={`Official seasons normally last ${r.rounds.officialSeasonRounds} weeks. Rosters lock at the start with at least ${s.minimumRoster} members. Switching guilds never transfers points.`}
          />
          <Note
            heading="Sync before closing"
            body="Only confirmed claims received by the server before closing count. Late uploads still reveal land but can’t claim a new season from an old adventure."
          />
          <T>{r.beta}</T>
        </>
      ) : (
        <>
          <T variant="goalLevel">Weekly rewards</T>
          <T>
            Claim {s.minimumCells} qualifying places across activities for
            participation. Claim {s.minimumCells} for your starting guild to
            earn its placing reward, even outside the top {s.countedMembers}.
          </T>
          <ListGroup>
            <View style={[row, { padding: 14 }]}>
              {["Place", "Guild", "Individual"].map((label) => (
                <T
                  key={label}
                  variant="status"
                  tone="textSecondary"
                  style={{ flex: 1 }}
                >
                  {label}
                </T>
              ))}
            </View>
            {w.guildCoins.map((coins, i) => (
              <View key={i} style={[row, { padding: 14 }]}>
                <T variant="coinValue" style={{ flex: 1 }}>
                  {["1st", "2nd", "3rd"][i]}
                </T>
                {[coins, w.boardCoins[i]].map((amount, k) => (
                  <View key={k} style={{ flex: 1 }}>
                    <CoinAmount size={20} amount={amount} />
                  </View>
                ))}
              </View>
            ))}
            <View style={[row, { padding: 14 }]}>
              <T variant="rowLabel" style={{ flex: 1 }}>
                Participation
              </T>
              <CoinAmount size={20} amount={w.participationCoins} />
            </View>
          </ListGroup>
          <T>
            Earn guild or participation coins, plus your best individual reward.
            Rewards follow a {r.reviewHours}-hour review.
          </T>
          {round?.seasonKind !== "official" && (
            <Note heading="Beta preseason" body="Round coins only." />
          )}
          <Note
            heading="Official seasons"
            body={`A guild podium needs two scoring guilds. Qualify in ${w.seasonItemRounds} released rounds for gear. Qualifying champion members earn ${w.championCoins} coins.`}
          />
        </>
      )}
    </>
  );
}
export function Visibility() {
  const api = useApi(),
    router = useRouter();
  const { value, reload } = useRead(useCallback(() => api.visibility(), [api]));
  const [busy, set] = useState(false),
    [error, fail] = useState(false);
  return (
    <SheetFrame testID="frontier-visibility">
      <T variant="title">Ranking visibility</T>
      <Note
        heading="Friends and guildmates"
        body="They can see your name and individual scores."
      />
      {value ? (
        <Card style={row}>
          <View style={{ flex: 1, gap: 4 }}>
            <T variant="cardTitle">Show on global boards</T>
            <T variant="subtitle" tone="textSecondary">
              Allow other Wayborn players to see your ranking.
            </T>
          </View>
          <Switch
            accessibilityLabel="Show on global boards"
            value={value.publicBoards}
            disabled={busy}
            onValueChange={async (next) => {
              set(true);
              const result = await api.setVisibility(next);
              set(false);
              fail(result?.publicBoards !== next);
              if (result) reload();
            }}
          />
        </Card>
      ) : (
        <Waiting failed={value === null} reload={reload} />
      )}
      <T>Blocked players stay hidden. Your route and location stay private.</T>
      {error && (
        <T tone="textDanger">Couldn’t confirm the change. Try again.</T>
      )}
      <Button label="Done" onPress={() => router.back()} />
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  scene: { height: 152, borderRadius: radius.card, overflow: "hidden", backgroundColor: color.backgroundDeep },
  sceneArt: { position: "absolute", left: 0, bottom: 0, width: "100%", height: "100%" },
  pills: { flexDirection: "row", justifyContent: "space-between", padding: 13 },
  pill: { height: 32, paddingHorizontal: 18, borderRadius: 16, justifyContent: "center", backgroundColor: color.backgroundDeep },
  upcoming: { gap: 8 },
  gear: { width: 26, height: 26 },
  race: { flexDirection: "row", alignItems: "center", gap: 20, minHeight: 60 },
  // Spacing from the approved frame 52; the screen adds 10 between blocks.
  raceHead: { marginTop: 15, gap: 3 },
  racers: { marginTop: 9 },
  raceRule: { marginTop: 7 },
  moreLinks: { marginTop: -10 },
  overviewScene: { marginTop: 9 },
  raceArt: { width: 38, alignItems: "center" },
  grow: { flex: 1 },
});
