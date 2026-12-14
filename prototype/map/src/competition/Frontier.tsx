import React, { useCallback, useMemo, useState } from "react";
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
import { largeSprite, miniSprite, itemIcon } from "../avatar/sprites";
import {
  AppText as T,
  Button,
  Card,
  Capsule,
  CoinAmount,
  GlassRoundButton,
  ListGroup,
  ListRow,
  RaisedSurface,
  Segmented,
  color,
  useReduceMotion,
} from "../ui";
import { competitionApi } from "./api";
import { countdownText, raceGap } from "./model";
import type { Board, Round, HistoryRound, BoardView, MyRound } from "./types";
import {
  Scene,
  Countdown,
  Podium,
  RankList,
  LinkRow,
  Glints,
  Rise,
  row,
  center,
  points,
  type Entry,
} from "./pieces";
import { items } from "./art";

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
  overview: "Weekly Frontier",
  board: "Weekly Frontier",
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
function Deadline({ duration, label }: { duration: number; label: string }) {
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
    <Capsule
      icon="timer"
      tone="gold"
      label={
        left <= 0
          ? "Updating"
          : label + (left < 60000 ? "<1m" : countdownText(left))
      }
    />
  );
}

export function FrontierScreen() {
  const { page, id, season, mode } = useLocalSearchParams<{
    page?: Page;
    id?: string;
    season?: string;
    mode?: Board;
  }>();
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
  const overview = (
    <>
      <Pressable accessibilityRole="button" onPress={() => go("season")}>
        <Scene height={220}>
          <View
            style={{
              ...StyleSheet.absoluteFill,
              padding: 16,
              justifyContent: "space-between",
              backgroundImage:
                "linear-gradient(transparent 35%, " +
                color.backgroundDeep +
                ")",
            }}
          >
            <View style={[row, { justifyContent: "space-between" }]}>
              <Capsule
                icon="flag"
                label={
                  active?.kind === "official"
                    ? "Season " + active.number
                    : "Beta"
                }
              />
              {deadline && data && (
                <Deadline
                  key={data.now}
                  duration={deadline - data.now}
                  label={
                    current
                      ? "Ends in "
                      : upcoming.length
                        ? "Starts in "
                        : "Reset in "
                  }
                />
              )}
            </View>
            <View>
              <T variant="overline" tone="textAccent">
                {current
                  ? "Round " +
                    current.round +
                    (current.rounds ? " of " + current.rounds : "")
                  : upcoming.length
                    ? "Upcoming"
                    : "Between rounds"}
              </T>
              <T variant="profileName">{active?.name ?? "Weekly Frontier"}</T>
            </View>
          </View>
        </Scene>
      </Pressable>
      {current ? (
        <RoundPanel
          key={current.id}
          api={api}
          id={current.id}
          page="overview"
          go={go}
          mode="guild"
        />
      ) : (
        <Note
          heading={upcoming.length ? "Get ready" : "No active round"}
          body={
            upcoming.length
              ? "Join a guild before the roster locks or compete individually."
              : "The next round hasn’t been scheduled yet."
          }
        />
      )}
      {latest && (
        <RaisedSurface>
          <LinkRow
            title={
              latest.status === "final"
                ? "Under review"
                : latest.status === "cancelled"
                  ? "Round cancelled"
                  : "Round results"
            }
            detail={title(latest)}
            icon="star"
            onPress={() => go("results", latest.id)}
          />
        </RaisedSurface>
      )}
      {upcoming.map((r) => (
        <Card key={r.id}>
          <T variant="cardTitle">{title(r)}</T>
          <T>Starts {date(r.startsAt)}</T>
          <Countdown
            seconds={Math.max(0, Math.floor((r.startsAt - data!.now) / 1000))}
          />
        </Card>
      ))}
      <ListGroup>
        <ListRow
          label="Rules and rewards"
          icon="info"
          onPress={() => go("rules")}
        />
        <ListRow
          label="Season history"
          icon="history"
          onPress={() => go("history")}
        />
        {active?.kind === "official" && (
          <ListRow
            label="Seasonal gear"
            icon="shirt"
            onPress={() => go("gear", undefined, active.number!)}
          />
        )}
      </ListGroup>
    </>
  );
  return (
    <PushedScreen
      title={names[view]}
      testID={"frontier-" + view}
      onBack={() => router.back()}
      accessory={
        <GlassRoundButton
          icon="retry"
          accessibilityLabel="Refresh Frontier"
          onPress={read.reload}
        />
      }
    >
      {!data ? (
        <Waiting failed={data === null} reload={read.reload} />
      ) : view === "overview" ? (
        overview
      ) : view === "rules" ? (
        <Rules api={api} />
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
      {view === "overview" && data?.nextSeason && (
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
}: {
  api: Api;
  id: string;
  page: Page;
  go: Go;
  mode: Board;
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
  const member = guild?.contributions?.find((m) => m.mine);
  const gap = raceGap(entries);
  const contribution = (
    <RaisedSurface>
      <LinkRow
        title="Your contribution"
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
  if (page === "overview")
    return (
      <>
        <View style={[row, { justifyContent: "space-between" }]}>
          <T variant="goalLevel">Guild race</T>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => go("board", id)}
          >
            <T variant="link" tone="textAccent">
              Full standings
            </T>
          </Pressable>
        </View>
        <Standings compact entries={entries.slice(0, 3)} />
        {gap ? (
          <T align="center">{gap}</T>
        ) : (
          guild && (
            <T align="center" tone="textSecondary">
              {guild.name} · {guild.rank ? "#" + guild.rank : "Unranked"} ·{" "}
              {points(guild.points ?? 0)}
            </T>
          )
        )}
        {contribution}
        <RaisedSurface>
          <LinkRow
            icon="walk"
            title="Individual standings"
            detail="Walk, Run and Cycle"
            onPress={() => go("board", id, undefined, "walk")}
          />
        </RaisedSurface>
      </>
    );
  if (page === "members")
    return (
      <>
        <T variant="goalLevel">{title(round)}</T>
        {guild ? (
          <>
            <Note
              heading={guild.name + " · " + points(guild.points ?? 0)}
              body="The top 15 scores count. Other members can still earn rewards."
            />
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
        <Note
          heading="Rankings may change"
          body={
            "Scoring is closed. Rewards are on hold" +
            (round.releaseAt ? " until " + date(round.releaseAt) : "") +
            "."
          }
        />
      )}
      <Standings entries={entries} night={round.status !== "active"} />
      {standings.myRank && (
        <T align="center" tone="textSuccess">
          {individual ? "Your rank" : "Your guild"} · #{standings.myRank}
        </T>
      )}
      {released &&
        (mine.rewards.length ? (
          <Button label="Reveal rewards" onPress={() => go("reward", id)} />
        ) : (
          <T>No rewards for this round.</T>
        ))}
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
function RewardRows({ rewards }: { rewards: MyRound["rewards"] }) {
  return (
    <ListGroup>
      {rewards.map((r, i) => (
        <ListRow
          key={i}
          label={
            r.item
              ? items[
                  r.item.endsWith("cap")
                    ? 0
                    : r.item.endsWith("pennant")
                      ? 1
                      : 2
                ]
              : r.kind === "guild"
                ? "Guild reward"
                : r.kind === "board"
                  ? "Individual reward"
                  : r.kind === "season_coins"
                    ? "Season champion"
                    : "Participation"
          }
          value={r.item ? "Unlocked" : r.coins + " coins"}
        />
      ))}
    </ListGroup>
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
      <Stage look={worn} still={still} />
      <Rise still={still} delay={320}>
        <View style={center}>
          <T variant="overline" tone="textSuccess">
            {mine.rewards.some((reward) => reward.item)
              ? "Added to your collection"
              : "Added to your wallet"}
          </T>
          <CoinAmount size={32} amount={total} />
        </View>
      </Rise>
      <RewardRows rewards={mine.rewards} />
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
  return (
    <View
      style={[center, { height: 260, overflow: "hidden", borderRadius: 22 }]}
    >
      <Image
        source={require("../../assets/ui/stage-wardrobe.png")}
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
        resizeMode="stretch"
      />
      <Glints still={still} />
      <Rise still={still}>
        <Image
          source={largeSprite(look)}
          resizeMode="contain"
          style={{ width: 182, height: 190 }}
        />
      </Rise>
    </View>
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
            "Claim 10 eligible cells in each of two rounds.",
            "Score 10 cells for the same top-three guild in each of two rounds.",
            "Score 10 cells for the champion guild in each of two rounds.",
          ][index]
        }
      />
      {owned.has(ids[index]) && (
        <Button
          label="View in collection"
          onPress={() => router.push("/item/" + ids[index])}
        />
      )}
    </>
  );
}
function Rules({ api }: { api: Api }) {
  const { value: r, reload } = useRead(useCallback(() => api.rules(), [api]));
  const [tab, set] = useState("Scoring");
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
            body="Claim unowned or rival ground. Each place scores once per player and guild per round. Guildmates keep their ground."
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
            body={`Your guild’s ${s.countedMembers} highest member scores count. Switching guilds never transfers points.`}
          />
          <Note
            heading="Individual score"
            body={`Your first claim sets the activity. Claim ${s.minimumCells} places in one activity to rank in Walk, Run or Cycle.`}
          />
          <Note heading="Ties" body={r.ties} />
          <T>{r.visibility}</T>
        </>
      ) : tab === "Schedule" ? (
        <>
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
            participation, or {s.minimumCells} for your starting guild to earn
            its placing reward. Members outside the top {s.countedMembers} still
            qualify.
          </T>
          <ListGroup>
            {w.guildCoins.map((coins, i) => (
              <ListRow
                key={i}
                label={["1st", "2nd", "3rd"][i]}
                value={`Guild ${coins} · Individual ${w.boardCoins[i]}`}
              />
            ))}
            <ListRow
              label="Participation"
              value={w.participationCoins + " coins"}
            />
          </ListGroup>
          <T>
            Earn guild or participation coins, plus your best individual reward.
            Rewards follow a {r.reviewHours}-hour review.
          </T>
          <Note heading="Beta preseason" body="Round coins only." />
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
      <T>Friends and guildmates can see your name and individual scores.</T>
      {value ? (
        <View style={[row, { justifyContent: "space-between" }]}>
          <T>Show on global boards</T>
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
        </View>
      ) : (
        <Waiting failed={value === null} reload={reload} />
      )}
      <T>
        Turn this on to show your ranking to other Wayborn players. Blocked
        players stay hidden. Your route and location stay private.
      </T>
      {error && (
        <T tone="textDanger">Couldn’t confirm the change. Try again.</T>
      )}
      <Button label="Done" onPress={() => router.back()} />
    </SheetFrame>
  );
}
