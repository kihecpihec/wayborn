import React, { useState } from "react";
import { View, Pressable, Image, Switch, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import {
  AppText as T,
  Button,
  Card,
  Capsule,
  Coin,
  CoinAmount,
  GlassRoundButton,
  Icon,
  ListGroup,
  ListRow,
  NavHeader,
  RaisedSurface,
  ScreenBackground,
  Segmented,
  SheetSurface,
  color as c,
  layout,
} from "../src/ui";
import { Emblem } from "../src/guild/parts";
import { items, outfit, relics } from "./art";
import {
  guilds,
  boards,
  modes,
  members,
  players,
  end,
  local,
  week,
  rounds,
  seasonTable,
  type Screen,
  type Jump,
} from "./fixtures";
import {
  ResetMap,
  Glints,
  Scene,
  Countdown,
  Podium,
  RankList,
  Sprite,
  LinkRow,
  Rise,
  center,
  row,
  points,
} from "./pieces";

const options = (labels: readonly string[]) => labels.map((value) => ({ value, label: value }));
const gap = { gap: layout.cardGap };
const dim = "textSecondary";
const remaining = 2 * 86400 + 4 * 3600 + 18 * 60 + 36;
const schedule = "Round 4 of 4";
type Props = {
  guildView: Screen;
  mode: string;
  setMode: (mode: string) => void;
  screen: Screen;
  go: Jump;
  back: () => void;
  compact: boolean;
  still: boolean;
  global: boolean;
  setGlobal: (value: boolean) => void;
  round: number;
  selectRound: (value: number) => void;
  item: number;
  selectItem: (value: number) => void;
};
function Heading({ title, action, press }: { title: string; action?: string; press?: () => void }) {
  return (
    <View style={[row, { justifyContent: "space-between" }]}>
      <T variant="goalLevel">{title}</T>
      {action && (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={press}>
          <T tone="textAccent" variant="link">
            {action}
          </T>
        </Pressable>
      )}
    </View>
  );
}
function Note({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: 4 }}>
      <T variant="cardTitle">{title}</T>
      <T tone={dim}>{body}</T>
    </View>
  );
}
function Overview({ go, compact, still }: Props) {
  const score = (
    <RaisedSurface>
      <LinkRow
        title="Heron"
        detail="2nd place · 54 pts behind Northgate"
        leading={<Emblem id="heron" width={32} />}
        onPress={() => go("members")}
        extra={<T variant="level">{points(1186)}</T>}
      />
    </RaisedSurface>
  );
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => go("season")}>
        {compact ? (
          <ResetMap reset={false} still={still} />
        ) : (
          <Scene height={220}>
            <View
              style={{
                ...StyleSheet.absoluteFill,
                justifyContent: "space-between",
                padding: 16,
                backgroundImage:
                  "linear-gradient(180deg, " + c.shadowSheet + ", transparent 40%, " + c.backgroundDeep + " 100%)",
              }}
            >
              <View style={[row, { justifyContent: "space-between" }]}>
                <Capsule label="Season 1" icon="flag" />
                <Capsule label="2d 04h left" icon="timer" tone="gold" />
              </View>
              <View>
                <T variant="overline" tone="textAccent">
                  {schedule}
                </T>
                <View style={[row, { justifyContent: "space-between" }]}>
                  <T variant="profileName">Founding season</T>
                  <Icon name="chevronRight" />
                </View>
              </View>
            </View>
          </Scene>
        )}
      </Pressable>
      {compact && (
        <View style={[row, { justifyContent: "space-between" }]}>
          <T variant="cardTitle">Founding season</T>
          <Capsule label="2d 04h left" icon="timer" tone="gold" />
        </View>
      )}
      {compact && score}
      <Heading title="Guild race" action="Full standings" press={() => go("guilds")} />
      {compact ? (
        <RankList entries={guilds.slice(0, 3)} />
      ) : (
        <Rise still={still}>
          <RaisedSurface>
            {guilds.slice(0, 3).map((g, i) => (
              <View
                key={g.name}
                style={[
                  row,
                  { height: 54, paddingHorizontal: 14, backgroundColor: g.mine ? c.successTint : undefined },
                ]}
              >
                <T variant="level" style={{ width: 16 }}>
                  {i + 1}
                </T>
                <Sprite entry={g} size={24} />
                <T variant="cardTitle" style={{ width: 86 }} tone={g.mine ? "textSuccess" : "textPrimary"}>
                  {g.name}
                  {g.mine ? " · You" : ""}
                </T>
                <View style={{ flex: 1, height: 6, backgroundColor: c.progressTrack, borderRadius: 4 }}>
                  <View
                    style={{
                      height: 6,
                      width: `${(100 * g.score) / guilds[0].score}%`,
                      backgroundColor: g.mine ? c.success : c.textSecondary,
                      borderRadius: 4,
                    }}
                  />
                </View>
                <T variant="level">{points(g.score)}</T>
              </View>
            ))}
          </RaisedSurface>
        </Rise>
      )}
      {!compact && (
        <T variant="status" tone={dim} align="center">
          Heron trails Northgate by 54 points.
        </T>
      )}
      <ListGroup>
        <LinkRow
          title="Your contribution"
          detail="188 pts for Heron"
          leading={<Sprite entry={players[2]} size={38} />}
          onPress={() => go("members")}
        />
        <LinkRow title="Individual standings" detail="3rd in Walk" icon="walk" onPress={() => go("individual")} />
        <LinkRow
          title="Seasonal gear"
          detail="3 exclusive items"
          leading={<Image source={{ uri: relics[0] }} style={{ width: 42, height: 18 }} />}
          onPress={() => go("gear")}
        />
      </ListGroup>
      <ListGroup>
        <ListRow label="Rules and rewards" icon="info" onPress={() => go("rules")} />
        <ListRow label="Season history" icon="history" onPress={() => go("history")} />
      </ListGroup>
    </>
  );
}

function Board(props: Props) {
  const { screen, go, compact, still } = props;
  const { mode, setMode } = props;
  const solo = screen === "solo" || screen === "late";
  const individual = screen === "individual";
  const entries = individual
    ? boards[mode as keyof typeof boards]
    : solo
      ? guilds.map((g) => ({ ...g, mine: false }))
      : guilds;
  // Preserve server ranks. A private place must never promote the next visible player.
  const filtered = individual && entries.some((entry, i) => (entry.rank ?? i + 1) > i + 1);
  return (
    <>
      <View style={[row, { justifyContent: "space-between" }]}>
        <T tone={dim} variant="status">
          Season 1 · {schedule}
        </T>
        <Capsule label="2d 04h left" icon="timer" />
      </View>
      <Segmented
        options={options(["Guilds", "Individual"])}
        value={individual ? "Individual" : "Guilds"}
        label="Standings"
        onChange={(v) => {
          if ((v === "Individual") !== individual) go(v === "Guilds" ? props.guildView : "individual");
        }}
      />
      {individual && <Segmented options={options(modes)} value={mode} label="Recorded mode" onChange={setMode} />}
      {solo && (
        <Card>
          <Note
            title={screen === "solo" ? "Playing solo" : "Roster locked"}
            body={
              screen === "solo"
                ? "Join a guild before the next round starts to score together. You can already compete individually."
                : "You joined after the start. Your claims count individually until the next roster locks."
            }
          />
        </Card>
      )}
      {filtered ? (
        <>
          <Card>
            <Note
              title="Some places are private"
              body="You see your friends, guildmates and players who opted in. Hidden players keep their places."
            />
          </Card>
          <RankList entries={entries} />
        </>
      ) : compact ? (
        <>
          <Scene height={114} night>
            <View
              style={{
                padding: 14,
                backgroundImage: "linear-gradient(90deg, " + c.surfacePanel + ", transparent)",
                alignItems: "flex-start",
              }}
            >
              <Capsule label="In the lead" icon="star" />
              <View style={[row, { marginTop: 8 }]}>
                <Sprite entry={entries[0]} size={36} />
                <T variant="title">{entries[0].name}</T>
              </View>
            </View>
          </Scene>
          <RankList entries={entries} />
        </>
      ) : (
        <>
          <Podium key={mode} entries={entries} still={still} />
          <RankList entries={entries.slice(3)} offset={3} />
        </>
      )}
      {individual ? (
        <RaisedSurface>
          <LinkRow
            icon="show"
            title="Visibility"
            detail={props.global ? "You appear on global boards" : "Friends, guild and opt-in players"}
            onPress={() => go("visibility")}
          />
        </RaisedSurface>
      ) : (
        !solo && (
          <RaisedSurface>
            <LinkRow
              title="Your contribution"
              detail="Heron · 188 pts from Walk"
              leading={<Sprite entry={players[2]} size={40} />}
              onPress={() => go("members")}
            />
          </RaisedSurface>
        )
      )}
      <T tone={dim} variant="subtitle" align="center">
        Live standings · Confirmed claims only
      </T>
    </>
  );
}

function Rules() {
  const [tab, set] = useState("Scoring");
  return (
    <>
      <Segmented options={options(["Scoring", "Schedule", "Rewards"])} label="Rules" value={tab} onChange={set} />
      {tab === "Scoring" ? (
        <>
          <Card>
            <T variant="goalLevel" tone="textAccent">
              Claimed ground
            </T>
            <T>
              Close a loop to claim unowned or rival ground. A guildmate keeps their territory, and you still
              discover the land.
            </T>
          </Card>
          <Note
            title="One point per cell"
            body="On each board, your first 200 eligible cells each earn a point. Every four more earn one extra point. For example, 212 cells earn 203 points."
          />
          <Note
            title="Guild standings"
            body="One division. A cell scores once per guild each week, for the first member to take it. The top 15 member scores count. Losing ground won’t erase those points."
          />
          <Note
            title="Individual standings"
            body="Claim 10 cells in a mode to rank. A cell counts once for you each week. The first claim sets its board. Walk, Run and Cycle use the recorded mode, even if you change specialization."
          />
          <Note
            title="Breaking a tie"
            body="Guild ties go to more ground held at closing. Next, the earlier last claim wins. Still tied? Both share the rank."
          />
        </>
      ) : tab === "Schedule" ? (
        <>
          <Card>
            <T variant="goalLevel">Monday at 00:00 UTC</T>
            <T>Next cutoff · {local(end)}</T>
          </Card>
          <Note
            title="Starting roster"
            body="Guilds need at least two members at the start. Scores stay with that roster even if you leave. You can compete individually without a guild."
          />
          <Note
            title="Sync before the cutoff"
            body="Only confirmed captures count. The server must receive your adventure before closing. Late uploads can’t score for a closed round. An adventure from a past season still reveals land but can’t claim it in the new one."
          />
          <Note
            title="24-hour review"
            body="Scores freeze at closing. Disqualifications can change places before rewards are issued. Cancelled rounds pay nothing."
          />
          <Note
            title="End of season"
            body="Weekly scores add up across four rounds in Season 1 and eight in later seasons. Ownership resets. Your discoveries are permanent."
          />
        </>
      ) : (
        <>
          <Card>
            <T variant="goalLevel">Weekly coins</T>
            {["Guild podium", "Individual podium"].map((v, i) => (
              <View key={v} style={[row, { justifyContent: "space-between" }]}>
                <T>{v}</T>
                <T variant="level" tone="textAccent">
                  {i ? "60 / 40 / 25" : "100 / 60 / 40"}
                </T>
                <Coin />
              </View>
            ))}
            <T variant="subtitle" tone={dim}>
              First, second and third place respectively
            </T>
          </Card>
          <Note
            title="Participation or guild reward"
            body="Claim 10 eligible cells to earn 15 coins. Score 10 cells for a podium guild to get its reward instead. Your best individual podium reward adds to this amount."
          />
          <Note
            title="Season rewards"
            body="Claim 10 cells in each of two rounds for the cap. Do that for the same top-three guild for a pennant. Champions also earn the laurel and 300 coins."
          />
          <Note
            title="Automatic delivery"
            body="Rewards arrive once after review. You can revisit results without collecting twice."
          />
        </>
      )}
    </>
  );
}

function Gear({ item, selectItem, still }: Props) {
  return (
    <>
      <T variant="overline" tone="textAccent">
        Founding season · Exclusive
      </T>
      <View style={{ height: 246, borderRadius: 22, overflow: "hidden" }}>
        <Image
          source={require("../assets/ui/stage-wardrobe.png")}
          style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
          resizeMode="stretch"
        />
        <View style={{ ...StyleSheet.absoluteFill, ...row, justifyContent: "space-evenly", paddingTop: 12 }}>
          {[false, true].map((f) => (
            <Rise key={String(f) + item} still={still}>
              <Image
                accessibilityLabel={f ? "Feminine base" : "Masculine base"}
                source={{ uri: outfit(item, f, false) }}
                resizeMode="contain"
                style={{ width: 144, height: 175 }}
              />
            </Rise>
          ))}
        </View>
      </View>
      <RaisedSurface style={[row, { justifyContent: "space-between", paddingHorizontal: 16, minHeight: 72 }]}>
        <T variant="cardTitle">On the map</T>
        {[false, true].map((f) => (
          <Image
            key={String(f)}
            accessibilityLabel={"Map sprite · " + (f ? "feminine" : "masculine")}
            source={{ uri: outfit(item, f, true) }}
            resizeMode="stretch"
            style={{ width: item === 1 ? 41 : 33, height: 38 }}
          />
        ))}
      </RaisedSurface>
      <ListGroup>
        {items.map((name, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: item === i }}
            onPress={() => selectItem(i)}
            style={[
              row,
              { paddingHorizontal: 16, height: 64, backgroundColor: item === i ? c.accentTint : undefined },
            ]}
          >
            <Image source={{ uri: relics[i] }} style={{ width: 54, height: 44 }} resizeMode="contain" />
            <View style={{ flex: 1 }}>
              <T variant="cardTitle">{name}</T>
              <T variant="caption" tone={dim}>
                {i === 1 ? "Pack" : "Headwear"}
              </T>
            </View>
            {item === i && <Icon name="check" color={c.accent} />}
          </Pressable>
        ))}
      </ListGroup>
      <Note
        title="How to earn it"
        body={
          [
            "Claim at least 10 cells in each of two rounds.",
            "Score 10 cells in each of two rounds for the same guild and finish the season in the top three.",
            "Score 10 cells in each of two rounds for the same guild and win the season together.",
          ][item]
        }
      />
      <T tone={dim} variant="subtitle">
        Preview only · Appearance has no effect on scoring.
      </T>
    </>
  );
}
const notices = {
  offline: [
    "You’re offline",
    "Reconnect to refresh standings. Sync adventures before the cutoff to score.",
    "Try again",
    "guilds",
  ],
  error: [
    "Standings unavailable",
    "We couldn’t load the latest scores. Your confirmed claims are safe.",
    "Try again",
    "guilds",
  ],
  empty: [
    "The ground is open",
    "No confirmed claims yet. Close a loop on your next adventure to put your guild on the board.",
    "How scoring works",
    "rules",
  ],
  denied: [
    "Members only",
    "You no longer have access to this roster. Previous points stay with the guild.",
    "View standings",
    "solo",
  ],
  cancelled: [
    "Round cancelled",
    "This round has ended without standings or rewards.",
    "See upcoming rounds",
    "upcoming",
  ],
  removed: [
    "Disqualified",
    "Your score was excluded during review. No rewards were issued for this round.",
    "Review the rules",
    "rules",
  ],
  noReward: [
    "No weekly reward",
    "You claimed 8 of 10 qualifying cells. You didn’t qualify for a weekly reward. Your discoveries are yours to keep.",
    "See reward rules",
    "rules",
  ],
  blank: [
    "No seasons yet",
    "Final results appear here after your first season closes and review ends.",
    "Weekly Frontier",
    "overview",
  ],
} as const;
function Content(p: Props) {
  const { screen: s, go, compact, still, round, selectRound } = p;
  if (s in notices) {
    const [title, body, label, dest] = notices[s as keyof typeof notices];
    return (
      <>
        <Scene night={s !== "empty"} height={242} />
        <View style={{ ...center, gap: 12, padding: 18 }}>
          <Icon
            name={s === "offline" ? "offline" : s === "denied" ? "lock" : s === "error" ? "alert" : "flag"}
            color={c.accent}
            size={32}
          />
          <T variant="title" align="center">
            {title}
          </T>
          <T align="center" tone={dim}>
            {body}
          </T>
        </View>
        <Button label={label} onPress={() => go(dest)} />
      </>
    );
  }
  switch (s) {
    case "overview":
      return <Overview {...p} />;
    case "guilds":
    case "individual":
    case "solo":
    case "late":
      return <Board {...p} />;
    case "gear":
      return <Gear {...p} />;
    case "rules":
      return <Rules />;
    case "visibility":
      return (
        <>
          <Card>
            <Note
              title="Friends and guild"
              body="You, your friends and guildmates can see your name and score. Blocked players never see each other on individual boards."
            />
          </Card>
          <RaisedSurface style={[row, { padding: 16 }]}>
            <View style={{ flex: 1 }}>
              <T variant="cardTitle">Show on global boards</T>
              <T variant="subtitle" tone={dim}>
                Anyone playing Wayborn can see your individual standings when this is on.
              </T>
            </View>
            <Switch
              accessibilityLabel="Show on global boards"
              value={p.global}
              onValueChange={p.setGlobal}
              trackColor={{ false: c.tileNeutral, true: c.success }}
            />
          </RaisedSurface>
          <T tone={dim}>Guild names, emblems and scores are public. Routes and live locations stay private.</T>
          <Button label="Done" onPress={p.back} />
        </>
      );
    case "members":
      return (
        <>
          <Card>
            <View style={row}>
              <Emblem id="heron" width={48} />
              <View style={{ flex: 1 }}>
                <T variant="title">Heron</T>
                <T tone={dim} variant="status">
                  2nd · Round 4
                </T>
              </View>
              <T variant="goalLevel" tone="textAccent">
                1,186 pts
              </T>
            </View>
            <T>Roster locked on {local(end - week)}. Your points stay with Heron for the round.</T>
          </Card>
          <Heading title="Member contributions" />
          <RankList entries={members} />
          <T variant="subtitle" tone={dim}>
            Confirmed first claims for Heron · Top 15 count
          </T>
          <Heading title="Your week" />
          <RaisedSurface style={{ padding: 14, gap: 6 }}>
            <View style={row}>
              <Icon name="walk" />
              <T style={{ flex: 1 }}>188 cells · Walk</T>
              <T variant="level">188 pts</T>
            </View>
            <T variant="subtitle" tone={dim}>
              Held now · 3.1 ha. Current area can change without affecting points.
            </T>
          </RaisedSurface>
        </>
      );
    case "stale":
      return (
        <>
          <ResetMap reset still />
          <Heading title="Refreshing territory" />
          <Note
            title="Your discoveries are still here"
            body="A new season has started. We’ll show ownership again when we can check the latest map."
          />
          <Button label="Try again" onPress={() => go("fresh")} />
        </>
      );
    case "pending":
      return (
        <>
          <Scene night height={190}>
            <View style={[StyleSheet.absoluteFill, center]}>
              <Emblem id="heron" width={80} />
            </View>
          </Scene>
          <Heading title="Waiting to sync" />
          <Card>
            <T variant="cardTitle">Walk · Today</T>
            <T tone={dim}>
              Your adventure is saved on this device. Its claims aren’t included in the standings yet.
            </T>
          </Card>
          <Note
            title="Sync before the cutoff"
            body={
              "The server needs to receive your adventure before " +
              local(end) +
              ". If it arrives late, it can still reveal ground but won’t score for this round."
            }
          />
          <Button label="View confirmed standings" onPress={() => go("guilds")} />
        </>
      );
    case "tie":
      return (
        <>
          <Scene height={164} night>
            <View style={[StyleSheet.absoluteFill, row, { justifyContent: "space-evenly" }]}>
              <Emblem id="northgate" width={64} />
              <Emblem id="heron" width={64} />
            </View>
          </Scene>
          <Heading title="Shared first place" />
          <T tone={dim}>
            Northgate and Heron finished level on points, ground held and time of last claim. Both receive
            first-place rewards.
          </T>
          <RankList entries={guilds.map((g, i) => (i === 1 ? { ...g, score: 1240, rank: 1 } : g))} />
          <Button label="How ties work" onPress={() => go("rules")} />
        </>
      );
    case "inbox":
      return (
        <>
          <T variant="overline" tone="textTertiary">
            Today
          </T>
          <ListGroup>
            <LinkRow
              title="Frontier rewards are in"
              detail="Heron placed second. See what you earned in the final round."
              icon="star"
              onPress={() => go("results")}
            />
          </ListGroup>
          <T variant="overline" tone="textTertiary">
            Yesterday
          </T>
          <ListGroup>
            <LinkRow
              title="A new season begins"
              detail="Ownership reset across the map. All your discoveries remain."
              icon="map"
              onPress={() => go("reset")}
            />
          </ListGroup>
        </>
      );
    case "loading":
      return (
        <View accessibilityState={{ busy: true }} style={gap}>
          <View style={[center, { height: 220 }]}>
            <ActivityIndicator color={c.accent} />
            <T style={{ marginTop: 16 }}>Loading standings…</T>
          </View>
          {[0, 1, 2, 3].map((i) => (
            <RaisedSurface key={i} style={{ height: 55, opacity: 1 - i * 0.15 }} />
          ))}
        </View>
      );
    case "upcoming":
    case "season":
    case "fresh":
    case "reset": {
      const fresh = s === "fresh",
        up = s === "upcoming",
        reset = s === "reset";
      return (
        <>
          {reset || s === "season" ? (
            <ResetMap reset={reset} still={still} />
          ) : (
            <Scene height={218} night={up}>
              <View style={{ padding: 16 }}>
                <Capsule icon="flag" label="Season 2" />
              </View>
            </Scene>
          )}
          <T variant="profileName">
            {fresh ? "A new frontier" : up ? "Next rounds" : reset ? "Territory reset" : "Founding season"}
          </T>
          {fresh ? (
            <Card>
              <T variant="overline" tone="textAccent">
                Round 1 of 8
              </T>
              <T>All territory starts unclaimed. Your guild has a fresh score and eight weeks to compete.</T>
            </Card>
          ) : reset ? (
            <Note
              title="Ownership cleared"
              body="Season 1 has ended. The old territory colors are gone. Your revealed map stays open."
            />
          ) : (
            <Card>
              <T variant="sectionHeader" align="center">
                {up ? "First round starts in" : "Ownership resets in"}
              </T>
              <Countdown seconds={remaining} />
              <T align="center" variant="status" tone={dim}>
                {local(end)}
              </T>
            </Card>
          )}
          {up ? (
            <>
              <ListGroup>
                {[1, 2].map((n) => (
                  <ListRow key={n} label={"Round " + n} value={local(end + (n - 1) * week)} />
                ))}
              </ListGroup>
              <Note
                title="Before the start"
                body="Join a guild before the roster locks. You can also compete individually."
              />
            </>
          ) : (
            <>
              {!fresh && !reset && (
                <Note
                  title="What resets"
                  body="Ownership and competition scores start over. Sync before the cutoff. Late uploads won’t score for this season."
                />
              )}
              <Note
                title="Discovery stays"
                body="Your revealed map, lifetime XP, level, coins, cosmetics, achievements and adventure history all carry over."
              />
            </>
          )}
          {reset ? (
            <Button label="See the new season" onPress={() => go("fresh")} />
          ) : fresh ? (
            <Button label="View standings" onPress={() => go("empty")} />
          ) : (
            <Button label={up ? "Read the rules" : "Seasonal gear"} onPress={() => go(up ? "rules" : "gear")} />
          )}
          <ListGroup>
            {!up && !fresh && !reset && (
              <ListRow label="Upcoming rounds" icon="clock" onPress={() => go("upcoming")} />
            )}
            <ListRow label="Season history" icon="history" onPress={() => go("history")} />
          </ListGroup>
        </>
      );
    }
    case "history":
      return (
        <>
          <T variant="overline" tone="textAccent">
            Season 1
          </T>
          <Pressable accessibilityRole="button" onPress={() => go("archive")}>
            <Scene height={206} night>
              <View
                style={{
                  ...StyleSheet.absoluteFill,
                  justifyContent: "flex-end",
                  padding: 16,
                  backgroundImage: "linear-gradient(transparent," + c.backgroundDeep + ")",
                }}
              >
                <T variant="title">Founding season</T>
                <T>21 Dec – 18 Jan · Final standings</T>
              </View>
            </Scene>
          </Pressable>
          <RaisedSurface>
            <LinkRow
              title="Heron · 2nd place"
              detail="4,410 season points"
              leading={<Emblem id="heron" width={32} />}
              onPress={() => go("archive")}
            />
          </RaisedSurface>
          <Heading title="Your rounds" />
          <ListGroup>
            {[3, 2, 1, 0].map((i) => (
              <LinkRow
                key={i}
                title={"Round " + (i + 1) + " · Heron #" + rounds[i].rank}
                detail={rounds[i].cells + " pts · Walk"}
                extra={<CoinAmount amount={rounds[i].coins} />}
                onPress={() => {
                  selectRound(i);
                  go("results");
                }}
              />
            ))}
          </ListGroup>
        </>
      );
    case "review":
    case "results":
    case "archive": {
      const archive = s === "archive",
        review = s === "review",
        result = rounds[round];
      const table = archive ? seasonTable : guilds;
      return (
        <>
          <View style={[row, { justifyContent: "space-between" }]}>
            <T variant="status" tone={dim}>
              Season 1 · {archive ? "All 4 rounds" : "Round " + (round + 1)}
            </T>
            <Capsule label={review ? "Under review" : "Final"} icon={review ? "timer" : "check"} />
          </View>
          {!archive && round !== 3 ? (
            <>
              <Scene height={170} night>
                <View style={[StyleSheet.absoluteFill, center]}>
                  <Emblem id="heron" width={80} />
                </View>
              </Scene>
              <T variant="title">Heron finished #{result.rank}</T>
              <Card>
                <T>{points(result.score)} for Heron</T>
                <T>{result.cells} pts · Walk</T>
                <CoinAmount amount={result.coins} />
              </Card>
              <Button label="Season history" onPress={() => go("history")} />
            </>
          ) : (
            <>
              {compact ? <RankList entries={table} /> : <Podium entries={table} night still={still} />}
              <Card>
                <T variant="goalLevel" tone="textAccent">
                  {review ? "24-hour review" : "Heron took second place"}
                </T>
                <T>
                  {review
                    ? "Scoring is closed. Places can change during review. Rewards are on hold until " +
                      local(end + 86400000) +
                      "."
                    : archive
                      ? "You qualified in all four rounds. Your cap and pennant are in your collection."
                      : "You added 188 points to Heron and placed third on the Walk board."}
                </T>
              </Card>
              {review ? (
                <Button label="Review the rules" onPress={() => go("rules")} />
              ) : (
                <Button label="Reveal rewards" onPress={() => go("reward")} />
              )}
              {!compact && <RankList entries={table.slice(3)} offset={3} />}
            </>
          )}
        </>
      );
    }
    case "reward":
      return (
        <>
          <View style={{ height: 266, borderRadius: 22, overflow: "hidden" }}>
            <Image
              source={require("../assets/ui/stage-wardrobe.png")}
              style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
              resizeMode="stretch"
            />
            <Glints still={still} />
            <View style={[StyleSheet.absoluteFill, center]}>
              <Rise still={still}>
                <Image
                  source={{ uri: outfit(1, false, false, true) }}
                  resizeMode="contain"
                  style={{ width: 190, height: 196, marginLeft: 32 }}
                />
              </Rise>
            </View>
          </View>
          <Rise still={still} delay={320}>
            <View style={[center, gap]}>
              <T variant="overline" tone="textSuccess">
                Round 4 · Added to your wallet
              </T>
              <View style={row}>
                <Coin size={36} />
                <T variant="largeTitle" tone="textAccent">
                  +85 coins
                </T>
              </View>
            </View>
          </Rise>
          <ListGroup>
            <ListRow label="Heron · 2nd" value="60 coins" />
            <ListRow label="Walk · 3rd" value="25 coins" />
          </ListGroup>
          <Heading title="Season 1 unlocks" />
          <ListGroup>
            {items.slice(0, 2).map((name, i) => (
              <LinkRow
                key={name}
                title={name}
                detail={i ? "Guild podium" : "Two qualifying rounds"}
                leading={
                  <Image source={{ uri: relics[i] }} style={{ width: 48, height: 44 }} resizeMode="contain" />
                }
                onPress={() => {
                  p.selectItem(i);
                  go("gear");
                }}
              />
            ))}
          </ListGroup>
          <Button label="Season history" variant="secondary" onPress={() => go("history")} />
        </>
      );
  }
}
export function Frontier(p: Props) {
  const titles: Partial<Record<Screen, string>> = {
    inbox: "Inbox",
    members: "Contributions",
    visibility: "Visibility",
    rules: "Rules",
    gear: "Seasonal gear",
    season: "Season 1",
    fresh: "Season 2",
    reset: "Season change",
    archive: "Season results",
    results: "Round results",
    reward: "Your rewards",
    history: "Season history",
  };
  const title = titles[p.screen] ?? "Weekly Frontier";
  const sheet = p.screen === "visibility";
  return (
    <ScreenBackground>
      <ScrollView
        aria-hidden={sheet}
        pointerEvents={sheet ? "none" : "auto"}
        key={p.screen}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 30, gap: 16 }}
      >
        <NavHeader
          title={sheet ? "Weekly Frontier" : title}
          onBack={p.screen === "overview" ? undefined : p.back}
          accessory={
            p.screen !== "rules" && (
              <GlassRoundButton
                icon={p.screen === "overview" ? "bell" : "info"}
                accessibilityLabel={p.screen === "overview" ? "Inbox" : "Competition rules"}
                onPress={() => p.go(p.screen === "overview" ? "inbox" : "rules")}
              />
            )
          }
        />
        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          {sheet ? <Board {...p} screen="individual" /> : <Content {...p} />}
        </View>
      </ScrollView>
      {sheet && (
        <View style={{ ...StyleSheet.absoluteFill, justifyContent: "flex-end", backgroundColor: c.surfaceGlass }}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Dismiss" onPress={p.back} />
          <SheetSurface title="Visibility" style={{ maxHeight: "95%" }}>
            <ScrollView contentContainerStyle={gap}>
              <Content {...p} />
            </ScrollView>
          </SheetSurface>
        </View>
      )}
    </ScreenBackground>
  );
}
