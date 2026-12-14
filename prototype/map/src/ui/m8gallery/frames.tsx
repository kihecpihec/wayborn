// Development-only M8 design frames. Composed from the shipped design-system components and synthetic fixtures;
// none of this is production UI. Each frame is a state the production screens must handle.
import React, { useState, type ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, Button, Capsule, Card, Icon, ListGroup, ListRow, ListFootnote, Segmented, color, layout, radius, type IconName } from "../index";
import { Emblem } from "../../guild/parts";
import { Portrait } from "../../social/parts";
import { countdownText } from "../../competition/model";
import type { Board, PlayerStanding } from "../../competition/types";
import { art, seasonItems, type SeasonItem } from "./art";
import { Coins, Countdown, GuildRankRow, Notice, PlayerRankRow, Podium, Row, Section, Sprite, Stat, pixel } from "./parts";
import { NOW, ROUND_END, ROUND_START, SEASON_END, boardView, contributions, guildRows, history, looks, mine, round, rules, state, walkRows } from "./fixtures";

export type Go = (id: string) => void;
export type Frame = { id: string; group: string; title: string; note: string; render: (go: Go) => ReactNode };

const mapTile = require("../../../assets/wayborn-map.png");
const left = ROUND_END - NOW;

function Screen({ title, back, go, children, footer }: { title: string; back?: string; go: Go; children: ReactNode; footer?: ReactNode }) {
  return (
    <View style={s.screen}>
      <View style={s.header}>
        {back ? <Pressable onPress={() => go(back)} accessibilityRole="button" accessibilityLabel="Back" style={s.back}><Icon name="back" size={20} color={color.textPrimary} /></Pressable> : <View style={s.back} />}
        <AppText variant="title" style={s.flex} numberOfLines={1}>{title}</AppText>
      </View>
      <ScrollView contentContainerStyle={s.body}>{children}</ScrollView>
      {footer}
    </View>
  );
}

type Tab = "standings" | "territory" | "rules";
const tabs = [{ value: "standings", label: "Standings" }, { value: "territory", label: "Territory" }, { value: "rules", label: "Rules" }] as const;

type Variant = "running" | "upcoming" | "late" | "review" | "final" | "cancelled" | "offline" | "noguild";
const variantNote: Record<Variant, string> = {
  running: "Provisional until Monday 00:00 UTC.", upcoming: "", late: "", review: "", final: "", cancelled: "", offline: "", noguild: "",
};

function Weekly({ variant, go, initial = "standings" }: { variant: Variant; go: Go; initial?: Tab }) {
  const [tab, setTab] = useState<Tab>(initial);
  const [reward, setReward] = useState(false);
  void variantNote;
  const live = variant === "running" || variant === "late";
  const chip = variant === "upcoming" ? <Countdown ms={left} prefix="Starts in" /> : live ? <Countdown ms={left} /> : variant === "review" ? <Capsule label={`In review · ${countdownText(20 * 3_600_000)} left`} icon="shieldCheck" tone="gold" /> : variant === "final" ? <Capsule label="Final" icon="confirmed" /> : variant === "cancelled" ? <Capsule label="Cancelled" icon="alert" /> : null;
  return (
    <Screen title="Weekly Frontier" back="gld04-running" go={go}>
      {variant === "offline" && <Notice icon="offline" title="You are offline" body="These standings were last updated 4 hours ago. Your adventures keep recording and will count once they sync." action={<Button label="Try again" variant="secondary" onPress={() => {}} />} />}
      {variant === "noguild" ? (
        <Notice icon="friends" title="Join a guild to compete" body="Guild standings need a guild of at least 2 members. You can still climb the walking, running and cycling boards on your own." action={<Button label="Find a guild" onPress={() => go("gld04-none")} />} />
      ) : variant === "upcoming" ? (
        <>
          <View style={s.row}>{chip}</View>
          <Notice icon="clock" title="Round 4 opens Monday 00:00 UTC" body="Rosters lock at the start. Guilds with at least 2 members compete; a player who joins later counts from the next round." />
          <Section title="Last round"><View style={s.card}>{guildRows.slice(0, 3).map((r) => <GuildRankRow key={r.guildId} row={r} />)}</View></Section>
        </>
      ) : (
        <>
          <View style={s.row}>{chip}<Capsule label="Round 3 of 8" icon="flag" /><Capsule label={variant === "cancelled" ? "No rewards" : "Roster locked Mon 00:00 UTC"} icon="lock" /></View>
          {variant === "late" && <Notice icon="info" title="You joined after the roster locked" body="Your cells this round still count for you and on the boards, but not for your guild. You are on the roster from round 4." />}
          {variant === "review" && <Notice icon="shieldCheck" title="Final standings are under review" body="Rewards arrive after the 24 hour review. A removed result re-ranks everyone before release." />}
          {variant === "cancelled" && <Notice icon="alert" title="This round was cancelled" body="No rewards were granted and no standings are kept. Your ground and discoveries are unchanged." tone="warn" />}
          <Segmented options={tabs} value={tab} onChange={setTab} label="Weekly Frontier sections" />
          {tab === "standings" && variant !== "cancelled" && (
            <>
              <Podium rows={guildRows.slice(0, 3)} />
              <View style={s.card}>{guildRows.slice(3).map((r) => <GuildRankRow key={r.guildId} row={r} />)}</View>
              <Card style={s.pad}>
                <AppText variant="sectionLabel" tone="textSecondary">Your contribution</AppText>
                <View style={s.row}><Stat value="188" label="cells claimed" /><Stat value="188" label="points" /><Stat value="#2" label="Heron rank" /></View>
                <Capsule label="Recorded as Walk" icon="walk" />
                <ListFootnote text="Full points for your first 200 cells this round, then 1 point per 4 more." />
              </Card>
              <Button label="Individual boards" variant="secondary" onPress={() => go("board-walk")} />
              {variant === "final" && <Button label="Collect round reward" onPress={() => { setReward(true); go("result-collected"); }} />}
              {reward ? null : null}
            </>
          )}
          {tab === "territory" && (
            <Card style={s.pad}>
              <AppText variant="sectionLabel" tone="textSecondary">Ground claimed by Heron</AppText>
              <View style={s.row}><Stat value="4,410" label="cells held" /><Stat value="+312" label="new this round" /></View>
              <ListFootnote text="Only ground inside your revealed map is shown on the Map. Fellow guild members' ground can't be captured." />
            </Card>
          )}
          {tab === "rules" && <RulesCard />}
        </>
      )}
    </Screen>
  );
}

function RulesCard() {
  return (
    <ListGroup>
      <ListRow label="Round" value="Mon 00:00 – Mon 00:00 UTC" icon="clock" />
      <ListRow label="Scoring" value="Claimed ground" icon="map" />
      <ListRow label="Full points" value={`first ${rules.scoring.fullPointCells} cells`} icon="check" />
      <ListRow label="After that" value="1 point per 4 cells" icon="sparkles" />
      <ListRow label="Guild score" value={`best ${rules.scoring.countedMembers} members`} icon="friends" />
      <ListRow label="Minimum to place" value={`${rules.scoring.minimumCells} cells`} icon="flag" />
      <ListRow label="Review" value="24 hours" icon="shieldCheck" />
    </ListGroup>
  );
}

function BoardScreen({ board, go, empty }: { board: Exclude<Board, "guild">; go: Go; empty?: boolean }) {
  const [b, setB] = useState<Exclude<Board, "guild">>(board);
  const rows = empty ? [] : walkRows;
  void boardView;
  return (
    <Screen title="Individual boards" back="gld12-running" go={go}>
      <Segmented options={[{ value: "walk", label: "Walk" }, { value: "run", label: "Run" }, { value: "cycle", label: "Cycle" }] as const} value={b} onChange={setB} label="Board mode" />
      <Capsule label="Friends, guild mates and opted-in players" icon="friends" />
      {rows.length === 0 ? (
        <Notice icon="map" title="No one is on this board yet" body="Claim at least 10 cells recorded as this mode to appear. Cells are recorded as the mode you chose when the adventure started." />
      ) : (
        <View style={s.card}>{rows.map((r: PlayerStanding) => <PlayerRankRow key={r.name} row={r} />)}</View>
      )}
      <Row icon="show" title="Who sees my name" detail="Friends and guild mates only" onPress={() => go("board-visibility")} />
      <ListFootnote text="A rank shows your best round points for this mode. Blocked players never appear." />
    </Screen>
  );
}

function Visibility({ go }: { go: Go }) {
  const [pub, setPub] = useState(false);
  return (
    <Screen title="Board visibility" back="board-walk" go={go}>
      <ListGroup>
        <ListRow label="Friends and guild mates" value="Always" icon="friends" />
        <ListRow label="Everyone on global boards" value={pub ? "On" : "Off"} icon="show" onPress={() => setPub(!pub)} valueTone={pub ? "textSuccess" : "textSecondary"} />
      </ListGroup>
      <ListFootnote text="Global boards show only your in-game name, look and points. Never your routes or location. You can switch this off any time." />
    </Screen>
  );
}

function MapFrame({ kind, go }: { kind: "countdown" | "resetday" | "post" | "stale"; go: Go }) {
  const banner = {
    countdown: { icon: "timer" as IconName, title: "Ground resets in 2d 04h", body: "Season 2 ends Monday 00:00 UTC. Your discoveries stay." },
    resetday: { icon: "alert" as IconName, title: "Ground resets tonight at 00:00 UTC", body: "Claim what you can. All ownership returns to the fog; discovered land is kept.", warn: true },
    post: { icon: "sparkles" as IconName, title: "Season 3 has begun", body: "Ownership starts fresh. Everything you discovered is still revealed." },
    stale: { icon: "offline" as IconName, title: "Ground may be out of date", body: "A new season began while you were offline. Ownership is hidden until the map syncs.", warn: true },
  }[kind];
  return (
    <View style={s.screen}>
      <Image source={mapTile} resizeMode="cover" style={[s.mapImg, pixel]} />
      <View style={s.mapOverlay}>
        <Notice icon={banner.icon} title={banner.title} body={banner.body} tone={"warn" in banner && banner.warn ? "warn" : "neutral"} />
        {kind === "post" && <Button label="See season recap" variant="secondary" onPress={() => go("season-end")} />}
      </View>
      <View style={s.mapAvatar}><Sprite source={art.baseMini.masculine} width={39} height={45} /></View>
    </View>
  );
}

function Result({ collected, go }: { collected: boolean; go: Go }) {
  return (
    <Screen title="Round 2 result" back="archive-list" go={go}>
      {!collected && <Notice icon="shieldCheck" title="In review for 20 more hours" body="Rewards are paid when the review ends. Nothing is taken back after release." />}
      <Card style={s.pad}>
        <View style={s.rowC}><Emblem id="heron" width={56} /><View style={s.flex}><AppText variant="title">Heron finished #1</AppText><AppText variant="caption" tone="textSecondary">4,120 points · 24 members</AppText></View></View>
        <ListGroup>
          <ListRow label="Guild place" value="+100" icon="shield" />
          <ListRow label="Walk board #2" value="+40" icon="walk" />
        </ListGroup>
        <ListFootnote text="One guild reward and your best single board reward are paid each round." />
        <View style={s.row}><AppText variant="stat">140</AppText><Coins amount={140} /></View>
      </Card>
      {collected ? <Notice icon="confirmed" title="Reward collected" body="140 coins added to your wallet." tone="good" /> : <Button label="Collect when review ends" variant="secondary" onPress={() => {}} disabled />}
    </Screen>
  );
}

function Archive({ go }: { go: Go }) {
  return (
    <Screen title="Season history" back="gld04-running" go={go}>
      {history.map((h) => (
        <Pressable key={`${h.seasonId}-${h.round}`} onPress={() => go("result-collected")} accessibilityRole="button">
          <Card style={s.pad}>
            <AppText variant="sectionLabel" tone="textSecondary">{h.season} · Round {h.round}</AppText>
            <View style={s.rowC}>
              {h.guild ? <Emblem id={h.guild.emblem} width={36} /> : null}
              <View style={s.flex}><AppText variant="rowLabel">{h.guild ? `${h.guild.name} · #${h.guild.rank}` : "No guild"}</AppText><AppText variant="caption" tone="textSecondary">{h.boards.map((b) => `${b.board} #${b.rank}`).join(" · ") || "No board place"}</AppText></View>
              <Coins amount={h.coins} />
            </View>
            {h.items.length > 0 && <Capsule label="Season items earned" icon="sparkles" tone="gold" />}
          </Card>
        </Pressable>
      ))}
      <ListFootnote text="Past standings are kept. Removed results are marked, not erased." />
    </Screen>
  );
}

function SeasonEnd({ go, next }: { go: Go; next?: boolean }) {
  return (
    <Screen title={next ? "Season 3" : "Season 2 is over"} back="gld04-running" go={go}>
      <Card style={s.pad}>
        <AppText variant="title">{next ? "A fresh map of ground" : "Heron finished #2"}</AppText>
        <AppText variant="body" tone="textSecondary">{next ? "Ownership started fresh. Discoveries, XP, coins and cosmetics are all kept. Round 1 begins Monday 00:00 UTC." : "Ground ownership resets at 00:00 UTC. What you discovered, your level, wallet and cosmetics stay with you."}</AppText>
      </Card>
      <Section title="Kept"><ListGroup><ListRow label="Discovered land" icon="map" value="Permanent" /><ListRow label="Level and XP" icon="sparkles" value="Permanent" /><ListRow label="Coins and cosmetics" icon="shop" value="Permanent" /></ListGroup></Section>
      <Section title="Reset"><ListGroup><ListRow label="Ground ownership" icon="flag" value="Cleared" /><ListRow label="Weekly standings" icon="history" value="Archived" /></ListGroup></Section>
      {!next && <Section title="Season items"><View style={s.row}>{seasonItems.slice(0, 2).map((i) => <ItemCard key={i.id} id={i.id} earned={i.id === "cap"} />)}</View></Section>}
      <Button label={next ? "Start exploring" : "See history"} onPress={() => go(next ? "gld04-running" : "archive-list")} />
    </Screen>
  );
}

function ItemCard({ id, earned }: { id: SeasonItem; earned?: boolean }) {
  const it = seasonItems.find((x) => x.id === id)!;
  return (
    <Card style={[s.pad, s.flex]}>
      <Image source={art[id].icon} style={[s.icon, pixel, !earned && { opacity: 0.4 }]} />
      <AppText variant="rowLabel">{it.name}</AppText>
      <AppText variant="caption" tone="textSecondary">{earned ? "Earned" : it.rule}</AppText>
    </Card>
  );
}

function Profile({ go }: { go: Go }) {
  return (
    <Screen title="Profile" go={go}>
      <View style={s.rowC}><Portrait look={looks.maja} size={64} /><View style={s.flex}><AppText variant="profileName">Maja K.</AppText><AppText variant="caption" tone="textSecondary">Heron · Level 14</AppText></View></View>
      <Section title="Seasons">
        <ListGroup>
          <ListRow label="Season 2 · so far" value="#2 Heron" icon="flag" onPress={() => go("gld12-running")} />
          <ListRow label="Founding season" value="2nd" icon="history" onPress={() => go("archive-list")} />
        </ListGroup>
        <View style={s.row}><Capsule label="Season Cap" icon="sparkles" tone="gold" /><Capsule label="Podium Pennant" icon="sparkles" tone="gold" /></View>
      </Section>
    </Screen>
  );
}

function Wardrobe({ go }: { go: Go }) {
  return (
    <Screen title="Wardrobe" go={go}>
      <Section title="Season exclusive" footnote="Season items can only be earned, never bought. They stay in your wardrobe after the season.">
        <View style={s.row}>{seasonItems.map((i) => <ItemCard key={i.id} id={i.id} earned={i.id !== "laurel"} />)}</View>
      </Section>
      <Capsule label="Locked: win the season with your guild" icon="lock" />
    </Screen>
  );
}

function Cosmetics({ go }: { go: Go }) {
  const bases = ["masculine", "feminine"] as const;
  return (
    <Screen title="Season cosmetics" go={go}>
      <AppText variant="caption" tone="textSecondary">Proposed artwork, same 21×26 pixel grid and palette family as the existing sprites. Pending owner approval.</AppText>
      <Section title="Character, both bases">
        {seasonItems.map((it) => (
          <View key={it.id} style={s.row}>{bases.map((b) => <Sprite key={b} source={art[it.id][b]} width={96} height={119} />)}<AppText variant="rowLabel" style={s.flex}>{it.name}</AppText></View>
        ))}
      </Section>
      <Section title="Map sprite size (13×15, shown 4× and at 1×)">
        {seasonItems.map((it) => (
          <View key={it.id} style={s.row}>{bases.map((b) => <Sprite key={b} source={art[it.id].mini[b]} width={52} height={60} />)}{bases.map((b) => <Sprite key={`x${b}`} source={art[it.id].mini[b]} width={13} height={15} />)}<AppText variant="caption" tone="textSecondary">{it.name}</AppText></View>
        ))}
      </Section>
      <Section title="On the map">
        <View style={s.tile}><Image source={mapTile} resizeMode="cover" style={[StyleSheet.absoluteFill, pixel]} /><View style={s.tileRow}>{seasonItems.flatMap((it) => bases.map((b) => <Sprite key={it.id + b} source={art[it.id].mini[b]} width={39} height={45} />))}</View></View>
      </Section>
    </Screen>
  );
}

function Inbox({ go }: { go: Go }) {
  const rows = [
    { icon: "flag" as IconName, t: "Heron finished #1 in round 2", d: "Rewards arrive after the 24 hour review." },
    { icon: "shield" as IconName, t: "Heron finished #1 · +140 coins", d: "Your round reward is ready." },
    { icon: "alert" as IconName, t: "A round result was removed", d: "Your guild's standing for round 1 changed after review." },
    { icon: "sparkles" as IconName, t: "Ground has reset for Season 3", d: "Your discoveries are unchanged." },
  ];
  return (
    <Screen title="Inbox" go={go}>
      <ListGroup>{rows.map((r) => <ListRow key={r.t} label={r.t} icon={r.icon} value={undefined} onPress={() => go("gld12-running")} accessibilityHint={r.d} />)}</ListGroup>
      {rows.map((r) => <AppText key={r.d} variant="caption" tone="textSecondary">{r.t}: {r.d}</AppText>)}
      <Section title="Push copy"><Card style={s.pad}><AppText variant="rowLabel">Wayborn</AppText><AppText variant="body">Heron finished #1 this round. Rewards arrive after review.</AppText></Card></Section>
    </Screen>
  );
}

function Disqualified({ go }: { go: Go }) {
  return (
    <Screen title="Result removed" back="inbox" go={go}>
      <Notice icon="alert" tone="warn" title="Your round 2 result was removed" body="Some activity did not meet the fair play rules, so it doesn't count for the standings. Your discoveries, XP and wallet are unchanged." />
      <Notice icon="info" title="After release" body="If a result is flagged after rewards were paid, it is marked in the archive. Standings and rewards already paid are not changed." />
    </Screen>
  );
}

function Protected({ go }: { go: Go }) {
  return (
    <Screen title="Adventure complete" go={go}>
      <Card style={s.pad}>
        <AppText variant="title">+14 new cells claimed</AppText>
        <ListGroup><ListRow label="Discovered" value="22" icon="map" /><ListRow label="Claimed" value="14" icon="flag" /><ListRow label="Guild ground kept" value="6" icon="shield" /></ListGroup>
      </Card>
      <Notice icon="shield" title="6 cells belong to a fellow guild member" body="Guild ground can't be captured by guild mates. Those cells stay with their owner and still revealed for you." />
    </Screen>
  );
}

function Errors({ go }: { go: Go }) {
  return (
    <Screen title="Weekly Frontier" back="gld04-running" go={go}>
      <Notice icon="alert" tone="warn" title="Standings couldn't load" body="Something went wrong on our side. Nothing you did is lost." action={<Button label="Try again" variant="secondary" onPress={() => {}} />} />
      <Notice icon="info" title="This round is no longer available" body="It may have been cancelled. Your ground and discoveries are unchanged." />
    </Screen>
  );
}

function GuildCard({ kind, go }: { kind: "running" | "upcoming" | "review" | "none"; go: Go }) {
  return (
    <Screen title="Heron" go={go}>
      <Card style={s.pad}>
        <View style={s.rowC}><Emblem id="heron" width={56} /><View style={s.flex}><AppText variant="title">Heron</AppText><AppText variant="caption" tone="textSecondary">24 members</AppText></View></View>
      </Card>
      <Pressable onPress={() => go(kind === "none" ? "gld12-noguild" : kind === "upcoming" ? "gld12-upcoming" : kind === "review" ? "gld12-review" : "gld12-running")} accessibilityRole="button" accessibilityLabel="Weekly Frontier">
        <Card style={s.pad}>
          <AppText variant="sectionLabel" tone="textSecondary">Weekly Frontier</AppText>
          {kind === "none" ? <AppText variant="body" tone="textSecondary">No round is running. The next opens Monday 00:00 UTC.</AppText> : (
            <View style={s.rowC}>
              <Capsule label={kind === "running" ? "#2 This week" : kind === "review" ? "#1 · In review" : "Starts in 2d 04h"} icon={kind === "running" ? "flag" : kind === "review" ? "shieldCheck" : "timer"} tone="gold" />
              {kind === "running" && <Countdown ms={left} />}
            </View>
          )}
        </Card>
      </Pressable>
    </Screen>
  );
}

const f = (id: string, group: string, title: string, note: string, render: Frame["render"]): Frame => ({ id, group, title, note, render });
const weekly = (v: Variant, title: string, note: string, tab: Tab = "standings"): Frame => f(`gld12-${v}${tab === "standings" ? "" : "-" + tab}`, "Weekly Frontier (GLD-12)", title, note, (go) => <Weekly key={`${v}${tab}`} variant={v} go={go} initial={tab} />);

export const frames: Frame[] = [
  f("gld04-running", "Guild overview (GLD-04)", "Card: round running", "Existing card gains the live rank and the countdown.", (go) => <GuildCard kind="running" go={go} />),
  f("gld04-upcoming", "Guild overview (GLD-04)", "Card: round upcoming", "Between rounds.", (go) => <GuildCard kind="upcoming" go={go} />),
  f("gld04-review", "Guild overview (GLD-04)", "Card: in review", "24 hour review hold.", (go) => <GuildCard kind="review" go={go} />),
  f("gld04-none", "Guild overview (GLD-04)", "Card: no round", "Nothing scheduled.", (go) => <GuildCard kind="none" go={go} />),
  weekly("running", "Standings: running", "Canonical GLD-12 plus a provisional banner-free layout."),
  weekly("upcoming", "Standings: upcoming", "Before the first claim of the round."),
  weekly("late", "Standings: joined too late", "Not on the roster this round."),
  weekly("review", "Standings: in review", "Frozen, 24 hour hold."),
  weekly("final", "Standings: final", "Reward ready to collect."),
  weekly("cancelled", "Standings: cancelled", "No rewards, no standings."),
  weekly("offline", "Standings: offline / stale", "Cached standings with a retry."),
  weekly("noguild", "Standings: no guild", "Boards still available."),
  weekly("running", "Territory tab", "Held ground summary.", "territory"),
  weekly("running", "Rules tab", "Trial rules at a glance.", "rules"),
  f("board-walk", "Individual boards", "Board: walk", "Friends, guild mates and opted-in players.", (go) => <BoardScreen board="walk" go={go} />),
  f("board-run", "Individual boards", "Board: run", "Mode-specific board.", (go) => <BoardScreen board="run" go={go} />),
  f("board-empty", "Individual boards", "Board: empty", "Under 10 cells.", (go) => <BoardScreen board="cycle" go={go} empty />),
  f("board-visibility", "Individual boards", "Visibility and opt-in", "Global boards are off by default.", (go) => <Visibility go={go} />),
  f("map-countdown", "Map and reset", "Map: countdown", "Season reset countdown near the end.", (go) => <MapFrame kind="countdown" go={go} />),
  f("map-resetday", "Map and reset", "Map: reset day", "Final day warning.", (go) => <MapFrame kind="resetday" go={go} />),
  f("map-post", "Map and reset", "Map: after reset", "Fresh ownership, discoveries kept.", (go) => <MapFrame kind="post" go={go} />),
  f("map-stale", "Map and reset", "Map: stale cache", "Cached territory from an ended season is hidden.", (go) => <MapFrame kind="stale" go={go} />),
  f("result-review", "Results", "Round result: in review", "Reward held for 24 hours.", (go) => <Result collected={false} go={go} />),
  f("result-collected", "Results", "Round result: collected", "Reward paid.", (go) => <Result collected go={go} />),
  f("archive-list", "History", "Season history", "Every round, with removed results marked.", (go) => <Archive go={go} />),
  f("season-end", "Season", "Season over", "What is kept and what resets.", (go) => <SeasonEnd go={go} />),
  f("season-new", "Season", "New season", "Fresh ground.", (go) => <SeasonEnd go={go} next />),
  f("profile-seasons", "Profile and wardrobe", "Profile: Seasons", "Season placements and earned items.", (go) => <Profile go={go} />),
  f("wardrobe-season", "Profile and wardrobe", "Wardrobe: Season exclusive", "Earned and locked states.", (go) => <Wardrobe go={go} />),
  f("cosmetics", "Cosmetics art", "Season cosmetics on both bases", "Large, map mini sprite and on a map tile.", (go) => <Cosmetics go={go} />),
  f("inbox", "Notifications", "Inbox and push", "Result, reward, removal and reset.", (go) => <Inbox go={go} />),
  f("disqualified", "Fair play", "Result removed", "Before and after release.", (go) => <Disqualified go={go} />),
  f("capture-protected", "Capture", "Guild ground kept", "Capture result note.", (go) => <Protected go={go} />),
  f("errors", "States", "Error and unavailable", "Failure and cancelled-round states.", (go) => <Errors go={go} />),
];

void [layout, radius, mine, round, state, contributions, SEASON_END, ROUND_START];

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 52, paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  body: { padding: 20, gap: 14, paddingBottom: 60 },
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" },
  rowC: { flexDirection: "row", gap: 12, alignItems: "center" },
  card: { backgroundColor: color.surfaceCard, borderRadius: radius.group, overflow: "hidden" },
  pad: { padding: 16, gap: 10 },
  icon: { width: 52, height: 52 },
  mapImg: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  mapOverlay: { position: "absolute", top: 60, left: 20, right: 20, gap: 10 },
  mapAvatar: { position: "absolute", top: 420, left: 175 },
  tile: { height: 130, borderRadius: radius.group, overflow: "hidden", justifyContent: "center" },
  tileRow: { flexDirection: "row", justifyContent: "space-around" },
});
