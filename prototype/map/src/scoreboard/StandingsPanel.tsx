// Local and National standings inside Frontier (design/journeys S01–S12, S28, S31, S33–S36).
// Every page is read fresh: a failed read shows no rival and no predicted place (SCOREBOARD-09).
import { useCallback, useMemo, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { useWalkSession } from "../WalkSession";
import { outingLabel } from "../activityMode";
import { largeSprite } from "../avatar/sprites";
import { normalizeAvatar } from "../avatar/appearance";
import { AppText as T, Button, FlatRow, Icon, LandscapeHero, Appear, color, journeys, useReduceMotion, type IconName } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { AreaHeader, HiddenLine, PinnedPlace, StandingRow, StandingsLink, StandingsLoading, StandingsPodium, StandingsState } from "./StandingsPieces";
import { scoreboardApi } from "./api";
import { countryName, finalLine, ordinal, ownLine, panelState, qualifyProgress, roundParts, scheduledCopy, type Scope } from "./model";
import type { StandingRow as Row, StandingsSettings, StandingsView } from "./types";

import { useAreaHint } from "./useAreaHint";
import { ActivityFilter, type Filter } from "./ActivityFilter";

type Loaded = { settings: StandingsSettings | null; view: StandingsView | null; rows: Row[]; readAt: number };

export function StandingsPanel({ scope, area, onScope }: { scope: Scope; area?: string; onScope?: (scope: Scope) => void }) {
  const account = useAccountId();
  // S08: name the adventure that keeps recording while the board can't refresh.
  const { session } = useWalkSession();
  const recording = (session.phase === "active" || session.phase === "waiting") ? outingLabel(session.mode) : null;
  const api = useMemo(() => scoreboardApi(account), [account]);
  const router = useRouter();
  const still = useReduceMotion();
  const [data, set] = useState<Loaded | undefined>();
  const hint = useAreaHint(!!data?.settings?.country && !area);
  const [browsing, setBrowsing] = useState(false);
  const [attempt, retry] = useState(0);
  const [mode, select] = useState<Filter>("all");
  const [more, setMore] = useState(false);
  const reload = useCallback(() => retry((n) => n + 1), []);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      void (async () => {
        const settings = await api.settings();
        const country = settings?.country ?? null;
        // National reads the country; Local reads the browsed or remembered municipality.
        const target = scope === "national" ? (country ?? undefined) : (area ?? settings?.municipality ?? undefined);
        const needsArea = scope === "local" && !target;
        const view = needsArea || !settings ? null : await api.view(target, undefined, undefined, mode);
        if (live) set({ settings, view, rows: view?.status === "ok" ? (view.rows ?? []) : [], readAt: Date.now() });
      })();
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- an explicit retry restarts the focused request
    }, [api, scope, area, attempt, mode]),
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

  const openArea = () => router.push({ pathname: "/standings-area", params: { mode: "browse" } });
  // S31: a fresh read shows the loading landscape, never the previous board.
  if (data === undefined) return <StandingsLoading />;
  const { settings, view, rows, readAt } = data;

  if (!settings) return <Offline reload={reload} recording={recording} />;
  if (hint && settings.country && hint.country !== settings.country && !settings.supported.includes(hint.country) && !browsing)
    // design/journeys S19: the notice under the tabs, the country in the beacon landscape and the way back home.
    return (
      <View testID="standings-travel">
        <View style={styles.travel} accessible accessibilityRole="summary">
          <Icon name="location" size={21} color={color.success} />
          <View style={styles.travelText}>
            <T variant="travelTitle">{`You’re in ${countryName(hint.country)} now`}</T>
            <T variant="travelLine" tone="textSecondary">{`${settings.municipalityLabel ?? countryName(settings.country)} stays saved for ${countryName(settings.country)}.`}</T>
          </View>
        </View>
        <LandscapeHero source={BACKDROP_STILLS.beacon} height={234} fadeTop={88.9} fadeBottom={117} style={styles.travelScene} />
        <T variant="travelWordmark" align="center" accessibilityRole="header" style={styles.travelCountry}>{countryName(hint.country)}</T>
        <View style={styles.travelBody}>
          <T variant="explanation" tone="textSecondary" align="center">Standings aren’t available here yet. Your captures still count on your map.</T>
        </View>
        <Button variant="tonal" label={"Browse " + countryName(settings.country)} onPress={() => setBrowsing(true)} style={styles.travelAction} />
      </View>
    );
  if (!settings.country || !settings.supported.includes(settings.country))
    return (
      <Empty icon="compass" title={settings.supported.length ? "Choose where you play" : "Standings aren’t available yet"}
        body={settings.supported.length ? "Pick your country and municipality to open your boards. Points always count where you capture." : "Local and national standings open country by country. Your captures still count on your map."}
        action={settings.supported.length ? { label: "Choose area", onPress: () => router.push({ pathname: "/standings-area", params: { mode: "home" } }) } : undefined} />
    );
  if (scope === "local" && !area && !settings.municipality)
    return <Empty icon="place" title="Choose your municipality" body="Your Local board opens there. Browsing never moves your points."
      action={{ label: "Choose municipality", onPress: () => router.push({ pathname: "/standings-area", params: { mode: "home" } }) }} />;

  const state = panelState(view);
  if (state === "loading") return <StandingsLoading />;
  const label = scope === "national" ? countryName(settings.country) : (view?.scope?.label ?? (area ? null : settings.municipalityLabel) ?? "Your municipality");
  const timing = view && state !== "offline" ? roundParts(view) : null;
  // S08, S09: the gold slot says why the board is missing.
  const left = state === "offline" ? "Offline" : state === "unavailable" ? "Updating" : timing?.left;
  const header = (
    <AreaHeader
      label={label}
      onArea={openArea}
      round={timing?.round || (state === "no_round" ? "No round yet" : "")}
      left={left}
      filter={<ActivityFilter value={mode} select={select} />}
    />
  );
  const join = !settings.agreed && state !== "offline" && (
    <StandingsLink testID="standings-join" icon="friends" title="Join the standings" highlight onPress={() => router.push("/standings-agreement")} />
  );
  const rulesLink = (
    <FlatRow ruled height={56} title="Rules and rewards" icon="gift" onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: scope } })} />
  );
  const historyLink = (
    <FlatRow ruled height={56} title="Season history" icon="history" onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "history" } })} />
  );

  if (state === "offline")
    return <View>{header}<Offline reload={reload} recording={recording} /></View>;
  if (state === "no_round" || state === "scheduled") {
    const c = view?.competition;
    const copy = state === "scheduled" && c ? scheduledCopy(c, view?.serverNow ?? readAt) : { title: "No round yet", line: "Rounds start on Mondays. Each season has eight rounds of 14 days." };
    return (
      <View>
        {header}
        <StandingsState testID="standings-scheduled" source={BACKDROP_STILLS.sunward} icon="clock" title={copy.title} line={copy.line}>
          <View style={styles.stateLink}>{rulesLink}</View>
          {join ? <View style={styles.links}>{join}</View> : null}
        </StandingsState>
      </View>
    );
  }
  if (state === "cancelled")
    return (
      <View>
        {header}
        <StandingsState testID="standings-cancelled" source={BACKDROP_STILLS.beacon} icon="circleX" iconColor={color.danger} title="Round cancelled"
          line="This round has no final places or rewards. You can still see earlier seasons.">
          <View style={styles.stateLink}>{historyLink}</View>
        </StandingsState>
      </View>
    );
  if (state === "unavailable")
    return (
      <View>
        {header}
        <StandingsState testID="standings-updating" source={BACKDROP_STILLS.hollow} icon="hourglass" title="Updating standings"
          line="We’re counting this round’s points. Your captures are saved.">
          <Button variant="tonal" label="Try again" onPress={reload} style={styles.stateAction} />
        </StandingsState>
      </View>
    );

  const own = view!.own!;
  // S11: your own final result in the landscape; no other player's place.
  if (state === "released") {
    const place = own.rank ?? own.place;
    return (
      <View testID="standings-released">
        {header}
        <LandscapeHero source={BACKDROP_STILLS.sunward} height={265} fadeTop={100.7} fadeBottom={132.5} style={styles.finalScene}>
          <Image source={largeSprite(normalizeAvatar(own.look ?? {}))} resizeMode="stretch" accessibilityIgnoresInvertColors
            style={[styles.finalSprite, { imageRendering: "pixelated" } as object]} />
        </LandscapeHero>
        <T variant="sectionLabel" tone="textAccent" align="center" style={styles.finalKicker}>
          {`Round ${view!.competition?.round ?? ""}   /   Final result`}
        </T>
        <T variant="finalTitle" align="center" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={styles.finalTitle}
          accessibilityLabel={place ? `You finished ${ordinal(place)} in ${label} with ${own.points} points` : `Not placed in ${label}, ${own.points} points`}>
          {place ? `${ordinal(place)} in ${label}` : `Not placed in ${label}`}
        </T>
        <T variant="finalPoints" tone="textSuccess" align="center" style={styles.finalPoints}>{`${own.points.toLocaleString("en")} points`}</T>
        <View style={[styles.rule, styles.finalRule]} />
        <View style={styles.finalLinks}>{rulesLink}{historyLink}</View>
      </View>
    );
  }

  const suppressed = state === "suppressed";
  const review = view!.phase === "review";
  const line = ownLine(own, scope, suppressed);
  // S01: the bar fills toward the next place; S05, S06: toward qualifying. None for the leader or a private place,
  // and while too few players publish (S06) only your own way to qualifying, never a gap to a hidden rival.
  const toQualify = qualifyProgress(own);
  const progress =
    toQualify != null
      ? toQualify
      : suppressed
        ? null
        : own.rank != null && own.rank > 1 && own.gap != null && own.points + own.gap > 0 && !review
        ? own.points / (own.points + own.gap)
        : null;
  const ownRow = (
    <PinnedPlace
      testID="standings-own"
      rank={line.place}
      name={own.name ?? "You"}
      look={own.look}
      line={review ? finalLine(view!.competition?.releaseAt, view!.serverNow ?? readAt) : suppressed && own.qualified ? "Qualified" : line.detail}
      points={own.points}
      progress={progress}
      tone={review || suppressed ? "lavender" : "mint"}
      accessibilityLabel={`Your place ${line.place === "–" ? "not shown" : line.place}, ${own.points} points, ${line.detail}`}
      style={suppressed ? styles.pinnedAfterState : styles.pinned}
    />
  );
  const scopeName = scope === "local" ? "Local" : "National";
  const visibility = !settings.agreed && (
    <StandingsLink testID="standings-visibility" icon="hide" title="Visibility settings" onPress={() => router.push("/profile/standings")} />
  );
  const hidden = settings.agreed && own.private ? <HiddenLine scope={scopeName} onPress={() => router.push("/profile/standings")} /> : null;
  // S06: below five publishers there is no board, only your own row.
  if (suppressed)
    return (
      <View>
        {header}
        <StandingsState testID="standings-waiting" source={BACKDROP_STILLS.bloom} icon="friends" title="Waiting for more players"
          line="Places appear once five qualifying players are visible on this board." />
        {ownRow}
        {join || visibility ? <View style={styles.links}>{join}{visibility}</View> : null}
        {scope === "local" && onScope ? (
          <View style={styles.national}>
            <StandingsLink icon="globe" title="View national standings" onPress={() => onScope("national")} testID="standings-view-national" />
          </View>
        ) : null}
      </View>
    );

  const podium = view!.podium ?? [];
  // The pinned row stands in for your own entry, so the list never repeats it.
  const list = rows.filter((r) => !r.mine && (podium.length < 3 || r.rank > 3));
  // S35: equal points go to whoever reached them first (D31 S4), so say why the place above is theirs.
  const above = own.rank != null ? [...podium, ...rows].find((r) => r.rank === own.rank! - 1 && !r.mine) : undefined;
  const tie = above && above.points === own.points ? above : undefined;
  return (
    <Appear style={styles.board}>
      {header}
      {podium.length === 3 ? (
        <StandingsPodium
          source={BACKDROP_STILLS[scope === "national" ? "frost" : "sunward"]}
          still={still}
          places={podium.map((r) => ({ name: r.name, points: r.points, look: r.look, mine: r.mine }))}
        />
      ) : null}
      {ownRow}
      {join || visibility ? <View style={styles.links}>{join}{visibility}</View> : hidden}
      <View style={join || visibility ? styles.listAfterLinks : hidden ? styles.listAfterHidden : review ? styles.listAfterReview : styles.list}>
        {list.map((r) => (
          <StandingRow key={r.rank} rank={r.rank} name={r.name} look={r.look} points={r.points}
            onOpen={r.profile ? () => router.push({ pathname: "/players/[name]", params: { name: r.name } }) : undefined} />
        ))}
      </View>
      {tie ? (
        <View style={styles.tie}>
          <T variant="standingsNote" tone="textAccent" testID="standings-tie">{`${tie.name} reached ${tie.points} points first.`}</T>
        </View>
      ) : null}
      {view!.next && <Button variant="secondary" label="Show more" loading={more} onPress={loadMore} style={styles.more} />}
      {view!.provisional && !review && <T variant="captionStrong" tone="textTertiary" align="center" style={styles.more}>Places are provisional until the round is reviewed.</T>}
    </Appear>
  );
}

function Empty({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: { label: string; onPress: () => void; secondary?: boolean } }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={40} color={color.textSecondary} />
      <T variant="cardTitle" align="center">{title}</T>
      <T tone="textSecondary" align="center">{body}</T>
      {action && <Button variant={action.secondary ? "secondary" : "primary"} label={action.label} onPress={action.onPress} style={styles.action} />}
    </View>
  );
}
/** S08: the read failed, so no rival and no predicted place; the adventure keeps recording. */
function Offline({ reload, recording }: { reload: () => void; recording: string | null }) {
  return (
    <StandingsState testID="standings-offline" source={BACKDROP_STILLS.beacon} icon="offline" title="Can’t refresh standings"
      line={recording ? `Your ${recording} is still recording. Check your connection and try again.` : "Check your connection and try again."}>
      <Button variant="tonal" label="Try again" onPress={reload} style={styles.stateAction} />
    </StandingsState>
  );
}

const styles = StyleSheet.create({
  // design/journeys S01: one column with the frame's own spacing; the header at 162, the landscape at 225, the
  // pinned card at 472, the rows from 570 (S36: the links at 559 and 621, the rows from 690).
  board: { gap: 0 },
  rule: { height: 1, backgroundColor: journeys.rule },
  pinned: { marginTop: 7 },
  // S06: your card 24 pt under the state's line, "View national standings" 41 pt under the card.
  pinnedAfterState: { marginTop: 24 },
  national: { marginTop: 36 },
  links: { marginTop: 16 },
  list: { marginTop: 10 },
  listAfterLinks: { marginTop: 13 },
  // S07: the hidden line at 551, the rows from 598. S10: the rows 13 pt under the card.
  listAfterHidden: { marginTop: 7 },
  listAfterReview: { marginTop: 13 },
  tie: { marginTop: 6, marginHorizontal: 2, minHeight: 45, justifyContent: "center" },
  more: { marginTop: 12 },
  // S08, S09: Try again 41 pt under the line; S12, S28: the link 74 pt under it.
  stateAction: { marginTop: 41, minHeight: 55 },
  stateLink: { marginTop: 74 },
  // S11: the landscape at 232, you at 299, the kicker at 471, the place at 503, the points at 567, the rule at 665
  // and the links from 684.
  finalScene: { marginTop: 7 },
  finalSprite: { position: "absolute", top: 67, left: 135.1, width: 119.9, height: 148 },
  finalKicker: { marginTop: -26, height: 18 },
  finalTitle: { marginTop: 14, height: 56 },
  finalPoints: { marginTop: 8, height: 38 },
  finalRule: { marginTop: 60 },
  finalLinks: { marginTop: 18 },
  // S19: the notice 356 × 86 at 175, the landscape at 284, the country at 505, the line at 567, the action at 692.
  travel: { marginTop: 13, marginHorizontal: -3, height: 86, borderRadius: 16, backgroundColor: journeys.surface, flexDirection: "row", alignItems: "flex-start", paddingLeft: 15, paddingTop: 18 },
  travelText: { marginLeft: 14, marginTop: -5, flex: 1 },
  travelScene: { marginTop: 23 },
  travelCountry: { marginTop: -13, height: 54 },
  travelBody: { marginTop: 8, minHeight: 72, marginHorizontal: 2, justifyContent: "center" },
  travelAction: { marginTop: 53, minHeight: 55 },
  empty: { alignItems: "center", gap: 10, paddingVertical: 28, paddingHorizontal: 10 },
  action: { alignSelf: "stretch", marginTop: 8 },
});
