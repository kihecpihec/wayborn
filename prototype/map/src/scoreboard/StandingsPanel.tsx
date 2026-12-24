// Local and National standings on the mountain (design/places frontier 01 to 20): your town at sunset, your country at night.
// Every board is read fresh: a failed read shows no rival and no predicted place (SCOREBOARD-09).
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { outingLabel } from "../activityMode";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { AppText as T, Appear, Button, Icon, places, usePlaceTheme } from "../ui";
import { useWalkSession } from "../WalkSession";
import { ActivityFilter, type Filter } from "./ActivityFilter";
import { scoreboardApi } from "./api";
import { climbed, firstTime } from "./ledge";
import { countryName, finalLine, ordinal, ownLine, panelState, qualifyProgress, roundParts, scheduledCopy, type PanelState, type Scope } from "./model";
import { AreaHeader, HiddenLine, PinnedPlace, PodiumPlates, RankBadge, StandingRow, StandingsLoading, SummitMessage, SummitRow } from "./StandingsPieces";
import { Climb, peakArt, podiumArt, trailArt, type Weather } from "./summit";
import type { StandingRow as Row, StandingsSettings, StandingsView } from "./types";
import { useAreaHint } from "./useAreaHint";

type Loaded = {
  settings: StandingsSettings | null; view: StandingsView | null; rows: Row[]; readAt: number;
  /** You gained a place since this phone last showed the board, or your result is new: shown once. */
  news: boolean;
};
/** What the mountain shows: a state of the board, or what is missing before there is one. */
type Kind = PanelState | "abroad" | "country" | "municipality";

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
        const news = state === "board" ? climbed(round, view?.own?.rank) : state === "released" ? firstTime("result " + round) : false;
        set({ settings, view, rows: view?.status === "ok" ? (view.rows ?? []) : [], readAt: Date.now(), news });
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

const podiumOf = (view: StandingsView | null | undefined) => (view?.podium ?? []).map((r) => ({ name: r.name, points: r.points, look: r.look, mine: r.mine }));

/** The scene behind a board. `look`: you, where nobody else may stand. */
export function standingsArt({ kind, scope, data }: Standings, header: number, look: unknown): PlaceArt {
  const usual: Weather = scope === "national" ? "night" : "sunset";
  switch (kind) {
    case "abroad": return trailArt("away", header, { look });
    case "country":
    case "municipality": return trailArt("sign", header, { look, x: 172 });
    case "released": return peakArt(usual === "night" ? "night" : "sunset", header, { look: data?.view?.own?.look ?? look, fresh: data?.news });
    case "offline": return podiumArt("clouds", header);
    case "unavailable": return podiumArt("mist", header);
    case "cancelled": return podiumArt("storm", header);
    case "scheduled":
    case "no_round": return podiumArt("dawn", header);
    case "board": return podiumArt(usual, header, podiumOf(data?.view), data?.news);
    case "loading": return podiumArt(usual, header);
  }
}

/** The part of a scene above the first words: from the header down to `to` in the frame. */
export function Stage({ to, header, children }: { to: number; header: number; children?: ReactNode }) {
  return <View style={[styles.stage, { height: (to - header) * useSceneScale() }]} pointerEvents="box-none">{children}</View>;
}

export function StandingsBody({ board, header, onScope }: { board: Standings; header: number; onScope: (scope: Scope) => void }) {
  const { kind, scope, area, data, hint, mode, select, more, loadMore, reload } = board;
  // Name the adventure that keeps recording while the board can't refresh.
  const { session } = useWalkSession();
  const recording = session.phase === "active" || session.phase === "waiting" ? outingLabel(session.mode) : null;
  const router = useRouter();
  const place = usePlaceTheme()!;
  const scale = useSceneScale();

  if (kind === "loading" || !data) return <><Stage to={560} header={header} /><StandingsLoading /></>;
  const { settings, view, rows, readAt, news } = data;
  const offline = (
    <SummitMessage testID="standings-offline" title="Can’t refresh the scoreboard"
      line={recording ? `Your ${recording} is still recording. Check your connection and try again.` : "Check your connection and try again."}>
      <Button variant="secondary" icon="retry" label="Try again" onPress={reload} style={styles.action} />
    </SummitMessage>
  );
  if (!settings) return <><Stage to={566} header={header} />{offline}</>;
  const home = () => router.push({ pathname: "/standings-area", params: { mode: "home" } });

  if (kind === "abroad" && hint)
    return (
      <View testID="standings-travel">
        <Stage to={470} header={header}>
          <View style={[styles.travel, { backgroundColor: place.surface }]} accessible accessibilityRole="summary">
            <Icon name="location" size={22} color={place.icon} />
            <View style={styles.travelText}>
              <T variant="stubTitle">{`You’re in ${countryName(hint.country)} now`}</T>
              <T variant="roundMeta" tone="textSecondary">{`${settings.municipalityLabel ?? countryName(settings.country)} stays saved for ${countryName(settings.country)}.`}</T>
            </View>
          </View>
        </Stage>
        <T variant="resultHeading" align="center" accessibilityRole="header">{countryName(hint.country)}</T>
        <T variant="placeLine" tone="textSecondary" align="center" style={styles.travelLine}>{"The scoreboard isn’t available here yet.\nYour captures still count on your map."}</T>
        <Button variant="secondary" label={"Browse " + countryName(settings.country)} onPress={board.browse} style={styles.action} />
      </View>
    );
  if (kind === "country")
    return (
      <>
        <Stage to={474} header={header} />
        <SummitMessage title="Choose where you play" line="Pick your country and municipality to open your boards. Points always count where you capture.">
          <Button icon="location" label="Choose area" onPress={home} style={styles.action} />
        </SummitMessage>
      </>
    );
  if (kind === "municipality")
    return (
      <>
        <Stage to={474} header={header} />
        <SummitMessage title="Choose your municipality" line={"Your Local board opens there.\nBrowsing never moves your points."}>
          <Button icon="location" label="Choose municipality" onPress={home} style={styles.action} />
        </SummitMessage>
      </>
    );

  const label = scope === "national" ? countryName(settings.country) : (view?.scope?.label ?? (area ? null : settings.municipalityLabel) ?? "Your municipality");
  const timing = view && kind !== "offline" ? roundParts(view) : null;
  // The gold words say what the weather shows.
  const left = kind === "offline" ? "Offline" : kind === "unavailable" ? "Updating" : timing?.left;
  const areaHeader = (
    <View style={styles.area}>
      <AreaHeader label={label} onArea={() => router.push({ pathname: "/standings-area", params: { mode: "browse" } })}
        round={timing?.round || (kind === "no_round" ? "No round yet" : "")} left={left} filter={<ActivityFilter value={mode} select={select} />} />
    </View>
  );
  const joins = !settings.agreed && kind !== "offline";
  const join = joins ? <SummitRow testID="standings-join" icon="friends" title="Join the scoreboard" onPress={() => router.push("/standings-agreement")} /> : null;
  const rulesLink = (rule = false) => (
    <SummitRow icon="gift" title="Rules and rewards" rule={rule} onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: scope } })} />
  );
  const historyLink = <SummitRow icon="history" title="Season history" onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "history" } })} />;

  if (kind === "offline") return <><Stage to={566} header={header}>{areaHeader}</Stage>{offline}</>;
  if (kind === "no_round" || kind === "scheduled") {
    const c = view?.competition;
    const copy = kind === "scheduled" && c ? scheduledCopy(c, view?.serverNow ?? readAt) : { title: "No round yet", line: "Rounds start on Mondays. Each season has eight rounds of 14 days." };
    return (
      <>
        <Stage to={566} header={header}>{areaHeader}<PodiumPlates players={[]} headerEnd={header} /></Stage>
        <SummitMessage testID="standings-scheduled" title={copy.title} line={copy.line}>
          <View style={styles.links}>{rulesLink(joins)}{join}</View>
        </SummitMessage>
      </>
    );
  }
  if (kind === "cancelled")
    return (
      <>
        <Stage to={566} header={header}>{areaHeader}</Stage>
        <SummitMessage testID="standings-cancelled" title="Round cancelled" line="This round has no final places or rewards. You can still see earlier seasons.">
          <View style={styles.links}>{historyLink}</View>
        </SummitMessage>
      </>
    );
  if (kind === "unavailable")
    return (
      <>
        <Stage to={566} header={header}>{areaHeader}</Stage>
        <SummitMessage testID="standings-updating" title="Updating the scoreboard" line={"We’re counting this round’s points.\nYour captures are saved."}>
          <Button variant="secondary" icon="retry" label="Try again" onPress={reload} style={styles.action} />
        </SummitMessage>
      </>
    );

  const own = view!.own!;
  // Your own final result alone on the peak; no other player's place.
  if (kind === "released") {
    const finished = own.rank ?? own.place;
    return (
      <View testID="standings-released">
        <Stage to={452} header={header}>
          {areaHeader}
          {finished ? <View style={[styles.finalRank, { top: (358 - header) * scale }]}><RankBadge rank={finished} /></View> : null}
        </Stage>
        <T variant="peakKicker" tone="textAccent" align="center">{`Round ${view!.competition?.round ?? ""}  ·  Final result`}</T>
        <T variant="peakTitle" align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={styles.finalTitle}
          accessibilityLabel={finished ? `You finished ${ordinal(finished)} in ${label} with ${own.points} points` : `Not placed in ${label}, ${own.points} points`}>
          {finished ? `${ordinal(finished)} in ${label}` : `Not placed in ${label}`}
        </T>
        <T variant="finalPoints" tone="textSuccess" align="center" style={styles.finalPoints}>{`${own.points.toLocaleString("en")} points`}</T>
        <View style={styles.finalLinks}>{rulesLink(true)}{historyLink}</View>
      </View>
    );
  }

  const review = view!.phase === "review";
  const line = ownLine(own, scope);
  // The bar fills toward the next place, or toward qualifying. None for the leader or a private place.
  const toQualify = qualifyProgress(own);
  const progress =
    toQualify != null
      ? toQualify
      : own.rank != null && own.rank > 1 && own.gap != null && own.points + own.gap > 0 && !review
        ? own.points / (own.points + own.gap)
        : null;
  const ownRow = (
    <Climb on={news && (own.rank ?? 0) > 3} by={56}>
      <PinnedPlace
        testID="standings-own"
        rank={line.place}
        name={own.name ?? "You"}
        look={own.look}
        line={review ? finalLine(view!.competition?.releaseAt, view!.serverNow ?? readAt) : line.detail}
        points={own.points}
        progress={progress}
        tone={review ? "ice" : "mint"}
        accessibilityLabel={`Your place ${line.place === "–" ? "not shown" : line.place}, ${own.points} points, ${line.detail}`}
      />
    </Climb>
  );
  const visibility = !settings.agreed && <SummitRow testID="standings-visibility" icon="hide" title="Visibility settings" onPress={() => router.push("/profile/standings")} />;
  const hidden = settings.agreed && own.private ? <HiddenLine scope={scope === "local" ? "Local" : "National"} onPress={() => router.push("/profile/standings")} /> : null;
  const under = join || visibility ? <View style={styles.under}>{join}{visibility}</View> : hidden ? <View style={styles.under}>{hidden}</View> : null;
  const podium = podiumOf(view);
  // Nobody has ten cells here yet (or everyone who does is hidden): the empty steps and your own way to a place.
  if (!podium.length)
    return (
      <>
        <Stage to={546} header={header}>{areaHeader}<PodiumPlates players={[]} headerEnd={header} /></Stage>
        {ownRow}
        {under}
        <SummitMessage testID="standings-empty" title="Nobody on the board yet" line="Capture 10 cells here to get a place." style={styles.empty} />
        {scope === "local" ? (
          <View style={styles.links}><SummitRow icon="globe" title="View the national scoreboard" onPress={() => onScope("national")} testID="standings-view-national" /></View>
        ) : null}
      </>
    );
  // Your card stands in for your own entry, so the list never repeats it.
  const list = rows.filter((r) => !r.mine && r.rank > 3);
  // Equal points go to whoever reached them first (D31 S4), so say why the place above is theirs.
  const above = own.rank != null ? [...view!.podium!, ...rows].find((r) => r.rank === own.rank! - 1 && !r.mine) : undefined;
  const tie = above && above.points === own.points ? above : undefined;
  return (
    <Appear>
      <Stage to={546} header={header}>{areaHeader}<PodiumPlates players={podium} headerEnd={header} /></Stage>
      {ownRow}
      {under}
      {tie ? <T variant="outlook" tone="textAccent" testID="standings-tie" style={styles.tie}>{`${tie.name} reached ${tie.points} points first.`}</T> : null}
      <View style={under ? styles.listAfter : tie ? null : styles.list}>
        {list.map((r) => (
          <StandingRow key={r.rank} rank={r.rank} name={r.name} look={r.look} points={r.points}
            onOpen={r.profile ? () => router.push({ pathname: "/players/[name]", params: { name: r.name } }) : undefined} />
        ))}
      </View>
      {view!.next && <Button variant="secondary" label="Show more" loading={more} onPress={loadMore} style={styles.more} />}
      <View style={styles.after}>{rulesLink(true)}{historyLink}</View>
      {view!.provisional && !review && <T variant="captionStrong" tone="textSecondary" align="center" style={styles.more}>Places are provisional until the round is reviewed.</T>}
    </Appear>
  );
}

const styles = StyleSheet.create({
  // The scene is as wide as the phone; the words keep the margins.
  stage: { marginHorizontal: -20 },
  area: { paddingHorizontal: 20, zIndex: 3 },
  // Under a state's line: a button after 31 pt, a row after 41.
  action: { marginTop: 31 },
  links: { marginTop: 38 },
  empty: { marginTop: 14 },
  // Under your card: a line or links after 4, the tie at 10; then the rows.
  under: { marginTop: 4 },
  list: { marginTop: 4 },
  listAfter: { marginTop: 2 },
  tie: { marginTop: 10, marginBottom: 8, marginLeft: 10 },
  more: { marginTop: 14 },
  after: { marginTop: 14 },
  finalRank: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  finalTitle: { marginTop: 6 },
  finalPoints: { marginTop: 10 },
  finalLinks: { marginTop: 46 },
  travel: { marginTop: 12, marginHorizontal: 20, minHeight: 66, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: places.summit },
  travelText: { flex: 1, gap: 2 },
  travelLine: { marginTop: 13 },
});
