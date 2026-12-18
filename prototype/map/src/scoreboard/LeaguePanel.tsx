import { useState } from "react";
import { ImageBackground, View } from "react-native";
import { useRouter } from "expo-router";
import { accountRpc } from "../auth/accountRpc";
import { useAccountId } from "../AccountContext";
import { Sprite, points, row, type Entry } from "../competition/pieces";
import { entryArt } from "../entry/EntryArt";
import { AppText as T, Button, FlatRow, Rule, color, radius } from "../ui";
import { ordinal, timeLeft } from "./model";

const tiers = ["", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Legend"];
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
  const [detail, show] = useState<"ranks" | "points" | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const mine = data.rows?.find((p) => p.mine);
  const ahead = data.rows?.find((p) => p.rank && p.rank === (mine?.rank ?? 0) - 1);
  const tier = tiers[data.tier];
  const contribution = data.contribution;
  const total = contribution?.points ?? 0;
  const renewals = contribution?.renewals ?? 0;
  const round = `Round ${data.round} of ${data.rounds}`;
  const enrollment = !guild && (
    <View>
      <FlatRow
        title={data.enabled ? "Leave after this round" : "Join next round"}
        icon="flag"
        detail={data.enabled ? "Your current result will still count." : "Compete with players in your rank."}
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          const result = await accountRpc<{ status: string }>(account, "league_enroll", {
            p_enabled: !data.enabled,
            p_revision: data.revision,
          });
          setBusy(false);
          if (result?.status === "ok") reload();
          else setFailed(true);
        }}
      />
      {failed && <Button label="Refresh league" onPress={reload} />}
    </View>
  );
  const links = (
    <View>
      <FlatRow
        title="Rules and rewards"
        icon="gift"
        onPress={() => router.push({ pathname: "/frontier", params: { page: "rules", section: guild ? "guilds" : "league" } })}
      />
      <FlatRow title="Season history" icon="history" onPress={() => router.push({ pathname: "/frontier", params: { page: "history" } })} />
    </View>
  );
  const scene = (
    <ImageBackground source={entryArt.mountains} imageStyle={{ borderRadius: radius.card }} style={{ height: 120, padding: 12 }}>
      <View style={{ ...row, justifyContent: "space-between" }}>
        {[
          round,
          data.phase === "active" ? timeLeft(data.endsAt - data.serverNow) + " left" : data.phase === "final" ? "In review" : "Final",
        ].map((label, i) => (
          <View key={label} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, backgroundColor: color.backgroundDeep }}>
            <T variant="captionStrong" tone={i ? "textPrimary" : "textAccent"}>
              {label}
            </T>
          </View>
        ))}
      </View>
      {mine && (
        <View style={{ alignSelf: "center" }}>
          <Sprite full size={50} entry={{ ...mine, name: mine.name ?? "", score: mine.points ?? 0 }} />
        </View>
      )}
    </ImageBackground>
  );
  if (data.status === "pending")
    return (
      <>
        <T variant="subheading">Results in review</T>
        <T>Standings will appear after review and grouping.</T>
        <Button label="Refresh" onPress={reload} />
      </>
    );
  if (data.status === "no_guild")
    return (
      <>
        <ImageBackground source={entryArt.mountains} imageStyle={{ borderRadius: radius.card }} style={{ height: 120 }} />
        <T variant="subheading">Guild leagues</T>
        <T>Join a guild to compete together. Your guild has its own rank, separate from yours.</T>
        <Rule />
        <T variant="cardTitle">How points work</T>
        <T>Each eligible territory counts once per guild per round. The top 15 contributions make up the guild score.</T>
        <Button label="Find a guild" onPress={() => router.navigate("/guild")} />
        {links}
      </>
    );
  if (data.status === "unseated")
    return (
      <>
        {scene}
        <T variant="subheading">{guild ? "No guild seat this round" : "Player league"}</T>
        <T>
          {guild
            ? "The roster was locked at the start of this round."
            : data.enabled
              ? "You’re enrolled for the next round."
              : "Join before the next round starts to enter your group."}
        </T>
        {enrollment}
        {links}
      </>
    );
  if (data.status === "released")
    return (
      <>
        {scene}
        <T variant="subheading">{data.round === data.rounds ? "Season results" : "Round results"}</T>
        <T variant="title" tone="textAccent">
          {data.name}
          {data.place ? " finished " + ordinal(data.place) : " · Unplaced"}
        </T>
        {data.settledTier && (
          <T>
            {points(data.points ?? 0)} · {tiers[data.settledTier]}
          </T>
        )}
        {data.round === data.rounds && data.nextTier && (
          <>
            <Rule />
            <T variant="cardTitle">Next season</T>
            <T variant="title">{tiers[data.nextTier]}</T>
            <T>Start two ranks below your final rank, never below Bronze.</T>
          </>
        )}
        {links}
      </>
    );
  if (!mine) return <T>No result for this round.</T>;
  if (detail)
    return (
      <>
        <FlatRow
          title={detail === "ranks" ? (guild ? "Guild ranks" : "Player ranks") : "Your contribution"}
          icon="back"
          chevron={false}
          onPress={() => show(null)}
        />
        <FlatRow
          title={mine.name ?? "You"}
          leading={<Sprite size={44} entry={{ ...mine, name: mine.name ?? "", score: mine.points ?? 0 }} />}
          detail={tier + " · " + round}
        />
        {detail === "ranks" ? (
          <>
            <View style={{ ...row, gap: 4 }}>
              {Array.from({ length: data.rounds }, (_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: i < data.round ? color.accent : color.surfaceRaised,
                  }}
                />
              ))}
            </View>
            <View>
              {tiers
                .slice(1)
                .reverse()
                .map((name, i) => {
                  const delta = 7 - i - data.tier;
                  return (
                    <FlatRow
                      key={name}
                      title={name}
                      icon={delta === 0 ? "shieldCheck" : "flag"}
                      value={delta === 0 ? "Current" : delta === 1 ? "Move up" : delta === -1 ? "Move down" : undefined}
                      valueTone={delta === 0 ? "textAccent" : "textSecondary"}
                    />
                  );
                })}
            </View>
            <T>After review, the top 20% move up and the bottom 20% move down. The rest stay.</T>
            <T>After eight rounds, start two ranks lower, never below Bronze.</T>
          </>
        ) : (
          <>
            <T variant="title" tone="textSuccess">
              {points(total)}
            </T>
            <T>{contribution?.counted ? "Your score is in the top 15 this round." : "Your points aren’t in the guild total."}</T>
            <View>
              <FlatRow title="New territories" value={String(total - renewals)} />
              <FlatRow title="Renewals" value={String(renewals)} />
              <FlatRow title="Your contribution" value={points(total)} />
              <FlatRow title="Guild total" value={points(mine.points ?? 0)} />
            </View>
            <T>Each territory counts once for your guild. Only the top 15 contributions count toward the guild total.</T>
          </>
        )}
      </>
    );
  const gap = ahead?.points != null && mine.points != null ? ahead.points - mine.points + 1 : null;
  return (
    <>
      {scene}
      <FlatRow
        testID="league-ranks"
        title={tier + (guild ? " guild league" : " league")}
        onPress={() => show("ranks")}
        detail={
          mine.rank
            ? ordinal(mine.rank) +
              (gap
                ? ` · ${gap} pts to take ${ordinal(mine.rank - 1)}`
                : mine.toTier && mine.toTier > data.tier
                  ? " · On track for " + tiers[mine.toTier]
                  : "")
            : "Not placed yet"
        }
      />
      <View>
        {data.rows?.map((p) => {
          const movement = !p.rank
            ? "Not placed"
            : !p.toTier
              ? "In review"
              : p.toTier > data.tier
                ? "Moving up"
                : p.toTier < data.tier
                  ? "Moving down"
                  : "Holding";
          return (
            <View
              key={p.rank ?? "own"}
              style={{
                ...row,
                minHeight: 58,
                paddingHorizontal: 10,
                ...(p.mine && {
                  backgroundColor: color.surfaceRaised,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: color.accent + "66",
                }),
              }}
            >
              <T tone={p.mine ? "textAccent" : "textSecondary"}>{p.rank ?? "–"}</T>
              {p.name && <Sprite size={38} entry={{ ...p, name: p.name, score: p.points ?? 0 }} />}
              <View style={{ flex: 1 }}>
                <T variant="cardTitle" numberOfLines={1}>
                  {p.name ?? "Private player"}
                  {p.mine ? (guild ? " · Your guild" : " · You") : ""}
                </T>
                <T
                  variant="captionStrong"
                  tone={movement === "Moving up" ? "textSuccess" : movement === "Moving down" ? "textAccent" : "textSecondary"}
                >
                  {movement}
                </T>
              </View>
              {p.points != null && (
                <T variant="level" tone={p.mine ? "textSuccess" : "textPrimary"}>
                  {points(p.points)}
                </T>
              )}
            </View>
          );
        })}
      </View>
      <Rule />
      {guild ? <FlatRow title="Your contribution" icon="shieldCheck" onPress={() => show("points")} /> : enrollment}
      {links}
    </>
  );
}
