// The boards of your municipality and your country (design/places frontier/giant 1, 2, 4 and 5): the giant holds the first
// three, and he sleeps when there is nothing to show. Every board is read fresh: a failed read shows no rival and no
// predicted place (SCOREBOARD-09).
import { useCallback, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { outingLabel } from "../activityMode";
import type { PlaceArt } from "../places/PlaceScreen";
import { AppText as T, Appear, Button, color, places } from "../ui";
import { useWalkSession } from "../WalkSession";
import { ActivityFilter, type Filter } from "./ActivityFilter";
import { scoreboardApi } from "./api";
import { aloneArt, boardArt, restArt, type Arrival } from "./GiantScene";
import { CrownFigure, EmptyMetal, GiantHeader, GiantMessage, InfoButton, LoadingRows, MetalNames, QuietLine, RaceRow, Under, placeWords } from "./GiantPieces";
import type { GiantId } from "./giant";
import { climbed, firstTime, shownBefore } from "./once";
import { countryName, finalLine, ordinal, ownLine, panelState, roundParts, scheduledCopy, type PanelState, type Scope } from "./model";
import type { StandingRow as Row, StandingsSettings, StandingsView } from "./types";
import { useAreaHint } from "./useAreaHint";

type Loaded = {
  settings: StandingsSettings | null; view: StandingsView | null; rows: Row[]; readAt: number;
  /** The first board of a visit wakes him up; later only a place you gained is shown, once. */
  arrival: Arrival;
};
/** What he shows: a state of the board, or what is missing before there is one. */
type Kind = PanelState | "abroad" | "country" | "municipality";

/** Your municipality has a mossy giant with a tree, your country a snowy one in front of the Alps. */
export const giantOf = (scope: Scope): GiantId => (scope === "national" ? "slovenia" : "maribor");
const wakeOf = (giant: GiantId) => "wake " + giant;

export type Standings = ReturnType<typeof useStandings>;

/** Reads one board while Frontier is open and `active`. */
export function useStandings(scope: Scope, area: string | undefined, active: boolean) {
  const account = useAccountId();
  const api = useMemo(() => scoreboardApi(account), [account]);
  const [data, set] = useState<Loaded | undefined>();
  const [browsing, setBrowsing] = useState(false);
  const [attempt, retry] = useState(0);
  const [mode, select] = useState<Filter>("all");
  const [more, setMore] = useState(false);
  const hint = useAreaHint(active && !!data?.settings?.country && !area);
  const reload = useCallback(() => retry((n) => n + 1), []);

  // Another board never shows this one's players while it loads.
  const board = `${scope} ${area ?? ""} ${mode} ${attempt}`;
  const [shown, setShown] = useState(board);
  if (shown !== board) {
    setShown(board);
    set(undefined);
  }

  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      let live = true;
      set(undefined);
      void (async () => {
        const settings = await api.settings();
        const country = settings?.country ?? null;
        // National reads the country; Local reads the browsed or remembered municipality.
        const target = scope === "national" ? (country ?? undefined) : (area ?? settings?.municipality ?? undefined);
        const needsArea = scope === "local" && !target;
        const view = needsArea || !settings ? null : await api.view(target, undefined, undefined, mode);
        if (!live) return;
        const round = [account, view?.scope?.code ?? view?.scope?.country ?? target, view?.competition?.id, mode].join(" ");
        const state = panelState(view);
        const gained = state === "board" && climbed(round, view?.own?.rank);
        const wakes = state === "board" && !!view?.podium?.length && firstTime(wakeOf(giantOf(scope)));
        const arrival = wakes ? "wakes" : gained && (view?.own?.rank ?? 9) <= 3 ? "gained" : null;
        set({ settings, view, rows: view?.status === "ok" ? (view.rows ?? []) : [], readAt: Date.now(), arrival });
      })();
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- an explicit retry restarts the focused request
    }, [api, account, scope, area, attempt, mode, active]),
  );

  const loadMore = async () => {
    const view = data?.view;
    if (!view?.next || more) return;
    setMore(true);
    const page = await api.view(view.scope?.code ?? view.scope?.country, view.next, view.competition?.id, mode);
    setMore(false);
    // A publication change makes old cursors stale: restart from the first page instead of mixing lists.
    if (!page || page.status !== "ok") return reload();
    set((d) => d?.view !== view ? d : { ...d, view: { ...d.view!, next: page.next }, rows: [...d.rows, ...(page.rows ?? [])] });
  };

  const settings = data?.settings;
  let kind: Kind;
  if (data === undefined) kind = "loading";
  else if (!settings) kind = "offline";
  else if (hint && settings.country && hint.country !== settings.country && !settings.supported.includes(hint.country) && !browsing) kind = "abroad";
  else if (!settings.country || !settings.supported.includes(settings.country)) kind = "country";
  else if (scope === "local" && !area && !settings.municipality) kind = "municipality";
  else kind = panelState(data.view);
  return { kind, scope, area, data, hint, mode, select, more, loadMore, reload, browse: () => setBrowsing(true) };
}

/** The giant behind a board. `look`: you, for your own result. */
export function standingsArt({ kind, scope, data }: Standings, look: unknown): PlaceArt {
  const giant = giantOf(scope);
  const view = data?.view;
  if (kind === "loading") return boardArt(giant, undefined, null, !shownBefore(wakeOf(giant)));
  if (kind === "released") return aloneArt(giant, { look: view?.own?.look ?? look }, view?.own?.rank ?? view?.own?.place ?? null);
  if (kind !== "board") return restArt(giant);
  if (!view?.podium?.length) return restArt(giant, false);
  return boardArt(giant, view.podium.map((row) => ({ key: row.name, look: row.look, mine: row.mine })), data!.arrival);
}

/** "Maribor ⌄", its round, the activities and the info sheet. `known`: the name while the board loads. */
export function StandingsHeader({ board, known, onInfo }: { board: Standings; known: string; onInfo: () => void }) {
  const { kind, scope, area, data, hint, mode, select } = board;
  const router = useRouter();
  const tint = places.giant[giantOf(scope)];
  const view = data?.view;
  const away = kind === "abroad" && hint;
  const unset = kind === "country" || kind === "municipality" || (kind === "offline" && !data?.settings);
  const title = away ? countryName(hint.country) : unset ? "Scoreboard"
    : scope === "national" ? (data?.settings?.country ? countryName(data.settings.country) : known)
      : (view?.scope?.label ?? (area || !data ? known : data.settings?.municipalityLabel) ?? known);
  const timing = view && kind !== "offline" && !away ? roundParts(view) : null;
  // The gold words say why he sleeps.
  const left = kind === "offline" ? "Offline" : kind === "unavailable" ? "Updating" : timing?.left;
  const named = !away && !unset;
  return (
    <GiantHeader testID="standings-area" title={title} loading={kind === "loading"} round={timing?.round || (kind === "no_round" ? "No round yet" : "")} left={left}
      {...(named && scope === "local" ? { opens: "down" as const, hint: "Changes the municipality", onTitle: () => router.push({ pathname: "/standings-area", params: { mode: "browse" } }) } : null)}
      actions={
        <>
          {named ? <ActivityFilter value={mode} select={select} ground={tint.bar} /> : null}
          <InfoButton onPress={onInfo} />
        </>
      } />
  );
}

export function StandingsBody({ board, coins, onScope }: {
  board: Standings;
  /** What a finished round paid you, when the server said so. */
  coins: number | null;
  onScope: (scope: Scope) => void;
}) {
  const { kind, scope, data, hint, more, loadMore, reload } = board;
  // Name the adventure that keeps recording while the board can't refresh.
  const { session } = useWalkSession();
  const recording = session.phase === "active" || session.phase === "waiting" ? outingLabel(session.mode) : null;
  const router = useRouter();
  const giant = giantOf(scope);
  // Without a board there are no places to number.
  const bare = <Under to="rest" />;
  const empty = <Under to="rest"><EmptyMetal /></Under>;

  if (kind === "loading" || !data) return <><Under to="board" /><LoadingRows giant={giant} label="Loading the scoreboard" testID="standings-loading" /></>;
  const { settings, view, rows, readAt, arrival } = data;
  if (!settings || kind === "offline")
    return (
      <>
        {empty}
        <GiantMessage giant={giant} testID="standings-offline" title="Can’t refresh the scoreboard"
          line={recording ? `Your ${recording} is still recording. Check your connection and try again.` : "Check your connection and try again."}>
          <Button variant="secondary" icon="retry" label="Try again" onPress={reload} />
        </GiantMessage>
      </>
    );
  const home = () => router.push({ pathname: "/standings-area", params: { mode: "home" } });
  if (kind === "abroad" && hint)
    return (
      <>
        {bare}
        <GiantMessage giant={giant} testID="standings-travel" title={`You’re in ${countryName(hint.country)} now`}
          line={`The scoreboard isn’t here yet, but your captures count on your map. ${settings.municipalityLabel ?? countryName(settings.country)} stays saved for ${countryName(settings.country)}.`}>
          <Button variant="secondary" label={"Browse " + countryName(settings.country)} onPress={board.browse} />
        </GiantMessage>
      </>
    );
  if (kind === "country")
    return (
      <>
        {bare}
        <GiantMessage giant={giant} title="Choose where you play" line="Pick your country and municipality to open your boards. Points always count where you capture.">
          <Button icon="location" label="Choose area" onPress={home} />
        </GiantMessage>
      </>
    );
  if (kind === "municipality")
    return (
      <>
        {bare}
        <GiantMessage giant={giant} title="Choose your municipality" line="Your local board opens there. Browsing never moves your points.">
          <Button icon="location" label="Choose municipality" onPress={home} />
        </GiantMessage>
      </>
    );

  const label = scope === "national" ? countryName(settings.country) : (view?.scope?.label ?? settings.municipalityLabel ?? "your municipality");
  const join = settings.agreed ? null : (
    <>
      <QuietLine giant={giant} testID="standings-join" icon="friends" text="Join the scoreboard" action="Join" onPress={() => router.push("/standings-agreement")} />
      <QuietLine giant={giant} testID="standings-visibility" icon="hide" text="Who sees your points" action="Settings" onPress={() => router.push("/profile/standings")} />
    </>
  );
  if (kind === "no_round" || kind === "scheduled") {
    const c = view?.competition;
    const copy = kind === "scheduled" && c ? scheduledCopy(c, view?.serverNow ?? readAt) : { title: "No round yet", line: "Rounds start on Mondays. Each season has eight rounds of 14 days." };
    return <>{empty}<GiantMessage giant={giant} testID="standings-scheduled" title={copy.title} line={copy.line}>{join}</GiantMessage></>;
  }
  if (kind === "cancelled") return <>{empty}<GiantMessage giant={giant} testID="standings-cancelled" title="Round cancelled" line="This round has no final places or rewards." /></>;
  if (kind === "unavailable")
    return (
      <>
        {empty}
        <GiantMessage giant={giant} testID="standings-updating" title="Updating the scoreboard" line="We’re counting this round’s points. Your captures are saved.">
          <Button variant="secondary" icon="retry" label="Try again" onPress={reload} />
        </GiantMessage>
      </>
    );

  const own = view!.own!;
  // Your own final result alone on his head; no other player's place.
  if (kind === "released") {
    const finished = own.rank ?? own.place;
    const ink = finished ? [places.metalInk.gold, places.metalInk.silver, places.metalInk.bronze][finished - 1] : undefined;
    return (
      <View testID="standings-released">
        <Under to="rest">{finished ? <CrownFigure ink={ink}>{finished > 3 ? ordinal(finished) : String(finished)}</CrownFigure> : null}</Under>
        <T variant="giantResult" align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header"
          accessibilityLabel={finished ? `You finished ${ordinal(finished)} in ${label} with ${own.points} points` : `Not placed in ${label}, ${own.points} points`}>
          {finished ? `${ordinal(finished)} in ${label}` : `Not placed in ${label}`}
        </T>
        <T variant="finalPoints" tone="textSuccess" align="center">{`${own.points.toLocaleString("en")} points`}</T>
        {coins ? (
          <View style={styles.coins} accessible accessibilityLabel={`${coins} coins`} testID="standings-coins">
            <Image source={COIN} style={styles.coin} accessibilityIgnoresInvertColors />
            <T variant="finalPoints">{`+${coins.toLocaleString("en")}`}</T>
          </View>
        ) : null}
      </View>
    );
  }

  const review = view!.phase === "review";
  const line = ownLine(own, scope);
  const podium = view!.podium ?? [];
  // Equal points go to whoever reached them first (D31 S4), so say why the place above is theirs.
  const above = own.rank != null ? [...podium, ...rows].find((r) => r.rank === own.rank! - 1 && !r.mine) : undefined;
  const tie = above && above.points === own.points ? `${above.name} reached ${above.points} points first` : null;
  const note = review ? finalLine(view!.competition?.releaseAt, view!.serverNow ?? readAt) : (tie ?? line.detail);
  const ownRow = (
    <RaceRow key="own" giant={giant} testID="standings-own" mine ice={review} rank={line.place} name="You" look={own.look ?? {}} points={own.points} note={note}
      noteColor={review ? places.ice : tie ? TIE : places.own} label={`Your place ${line.place === "–" ? "not shown" : line.place}, ${own.points} points, ${note}`} />
  );
  const hidden = settings.agreed && own.private ? (
    <QuietLine giant={giant} testID="standings-hidden" icon="hide" text={`Hidden from ${scope === "local" ? "Local" : "National"}`} action="Change in Settings" onPress={() => router.push("/profile/standings")} />
  ) : null;
  // Nobody has ten cells here yet (or everyone who does is hidden): his empty hands and your own way to a place.
  if (!podium.length)
    return (
      <>
        {empty}
        <View style={styles.first}>{ownRow}</View>
        {join ?? hidden}
        <GiantMessage giant={giant} testID="standings-empty" title="Nobody on the board yet" line="Capture 10 cells here to get a place." style={styles.nobody}>
          {scope === "local" ? <Button variant="secondary" icon="globe" label="View the national scoreboard" onPress={() => onScope("national")} testID="standings-view-national" /> : null}
        </GiantMessage>
      </>
    );
  const others = rows.filter((r) => !r.mine && r.rank > 3);
  const leads = own.rank === 1 && !review;
  // On his head or in his hands you don't need a row as well, unless it says how to get higher in a full list.
  const onHim = own.rank != null && own.rank <= 3;
  const alone = onHim && !others.length;
  const row = (r: Row, i: number, all: readonly Row[]) => (
    <RaceRow key={r.rank} giant={giant} rank={String(r.rank)} name={r.name} look={r.look} points={r.points} line={i < all.length - 1} label={placeWords(r.rank, r.name, r.points)}
      onOpen={r.profile ? () => router.push({ pathname: "/players/[name]", params: { name: r.name } }) : undefined} />
  );
  // Near the top the list keeps its order; further down you come first, so that you always see yourself.
  const before = own.rank != null && own.rank <= 6 ? others.filter((r) => r.rank < own.rank!) : [];
  const after = others.filter((r) => !before.includes(r));
  return (
    <>
      <Under to="board"><MetalNames players={podium} arrival={arrival} /></Under>
      {alone ? <T testID="standings-own" variant="gapLine" tone={review ? undefined : "textSuccess"} align="center" style={[styles.gap, review && { color: places.ice }]} accessibilityLabel={`Your place ${own.rank}, ${own.points} points, ${note}`}>{note}</T> : null}
      <Appear key={String(arrival)}>
        {before.map((r, i) => row(r, i, before))}
        {alone || leads ? null : ownRow}
        {join ?? hidden}
        {after.map((r, i) => row(r, i, after))}
        {view!.next && <Button variant="secondary" label="Show more" loading={more} onPress={loadMore} style={styles.more} />}
        {view!.provisional && !review && <T variant="captionStrong" align="center" style={[styles.more, { color: places.giant[giant].words }]}>Places are provisional until the round is reviewed.</T>}
      </Appear>
    </>
  );
}
const COIN = require("../../assets/ui/coin.png");
const TIE = color.accent;

const styles = StyleSheet.create({
  first: { marginTop: 8 },
  nobody: { paddingTop: 14 },
  gap: { marginTop: 30 },
  more: { marginTop: 14 },
  coins: { marginTop: 22, alignSelf: "center", minWidth: 120, height: 44, borderRadius: 22, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#00000047" },
  coin: { width: 24, height: 24 },
});
