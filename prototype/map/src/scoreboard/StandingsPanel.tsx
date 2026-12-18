// Local and National standings inside Frontier (design/scoreboard S01, S02, S05–S12, S28).
// Every page is read fresh: a failed read shows no rival and no predicted place (SCOREBOARD-09).
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { AppText as T, AvatarPortrait, Button, Icon, color, radius, useReduceMotion, type IconName } from "../ui";
import { faceUri } from "../avatar/spriteUris";
import { Podium, points, type Entry } from "../competition/pieces";
import { scoreboardApi } from "./api";
import { countryName, ordinal, ownLine, panelState, roundLine, type Scope } from "./model";
import type { StandingRow, StandingsSettings, StandingsView } from "./types";

import { useAreaHint } from "./useAreaHint";
import { ActivityFilter, type Filter } from "./ActivityFilter";

type Loaded = { settings: StandingsSettings | null; view: StandingsView | null; rows: StandingRow[] };

export function StandingsPanel({ scope, area }: { scope: Scope; area?: string }) {
  const account = useAccountId();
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
        if (live) set({ settings, view, rows: view?.status === "ok" ? (view.rows ?? []) : [] });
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
  if (data === undefined) return <Center><ActivityIndicator color={color.accent} /></Center>;
  const { settings, view, rows } = data;

  if (!settings) return <Offline reload={reload} />;
  if (hint && settings.country && hint.country !== settings.country && !settings.supported.includes(hint.country) && !browsing)
    return (
      <Empty
        icon="compass"
        title={`You’re in ${countryName(hint.country)} now`}
        body={`Standings aren’t available here yet. ${settings.municipalityLabel ?? countryName(settings.country)} stays saved.`}
        action={{ label: "Browse " + countryName(settings.country), onPress: () => setBrowsing(true) }}
      />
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
  const label = scope === "national" ? countryName(settings.country) : (view?.scope?.label ?? "Your municipality");
  const header = (
    <View style={styles.header}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label}. Change area`} onPress={openArea} style={styles.area}>
          <T variant="subheading" numberOfLines={1} style={styles.shrink}>
            {label}
          </T>
          <Icon name="chevronUpDown" size={18} color={color.accent} />
        </Pressable>
        <ActivityFilter value={mode} select={select} />
      </View>
      {view && state !== "offline" && (
        <T variant="rowValue" tone="textSecondary">
          {roundLine(view) || (state === "no_round" ? "No round yet" : "")}
        </T>
      )}
    </View>
  );
  const join = !settings.agreed && state !== "offline" && (
    <Pressable accessibilityRole="button" testID="standings-join" onPress={() => router.push("/standings-agreement")} style={styles.join}>
      <Icon name="person" size={22} color={color.accent} />
      <View style={styles.grow}>
        <T variant="cardTitle">Join the standings</T>
        <T variant="subtitle" tone="textSecondary">Show your name and place to other players.</T>
      </View>
      <Icon name="chevronRight" size={18} color={color.textSecondary} />
    </Pressable>
  );

  if (state === "offline")
    return <>{header}<Offline reload={reload} /></>;
  if (state === "loading") return <Center><ActivityIndicator color={color.accent} /></Center>;
  if (state === "no_round" || state === "scheduled")
    return <>{header}{join}<Empty icon="clock" title="Next round starts Monday" body="Rounds last 14 days. Eight rounds make a season." /></>;
  if (state === "cancelled")
    return <>{header}<Empty icon="alert" title="This round was cancelled" body="No places or rewards are given for it. Earlier seasons stay in your history." /></>;
  if (state === "unavailable")
    return <>{header}<Empty icon="saving" title="Standings are updating" body="Points for this round are being counted. Nothing you captured is lost." action={{ label: "Try again", onPress: reload, secondary: true }} /></>;

  const own = view!.own!;
  if (state === "released") {
    const place = own.rank ?? own.place;
    return (
      <>
        {header}
        <View style={styles.result} accessible accessibilityLabel={place ? `You finished ${place} in ${label} with ${own.points} points` : `${own.points} points in ${label}`}>
          <T variant="title" tone="textAccent">{place ? `${ordinal(place)} in ${label}` : "Not placed"}</T>
          <T tone="textSecondary">{points(own.points)}</T>
        </View>
      </>
    );
  }

  const suppressed = state === "suppressed";
  const line = ownLine(own, scope, suppressed);
  const ownRow = (
    <View style={styles.own} accessible accessibilityRole="summary" accessibilityLabel={`Your place ${line.place === "–" ? "not shown" : line.place}, ${own.points} points, ${line.detail}`} testID="standings-own">
      <T variant="level" tone="textAccent" align="center" style={styles.rank}>{line.place}</T>
      {own.look && <AvatarPortrait size={40} source={{ uri: faceUri(own.look) }} />}
      <View style={styles.grow}>
        <T variant="cardTitle" numberOfLines={1}>{own.name ? `${own.name}  ·  You` : "You"}</T>
        <T variant="subtitle" tone={line.tone === "success" ? "textSuccess" : line.tone === "accent" ? "textAccent" : "textSecondary"}>{line.detail}</T>
      </View>
      <T variant="level" tone={own.qualified ? "textSuccess" : "textPrimary"}>{points(own.points)}</T>
    </View>
  );
  if (suppressed)
    return (
      <>
        {header}{join}
        <Empty icon="friends" title="Standings open at 5 players" body="Places, rivals and gaps appear once five players qualify and choose to be shown." />
        {ownRow}
      </>
    );

  const podium = view!.podium ?? [];
  const entries: Entry[] = podium.map((r) => ({ name: r.name, score: r.points, rank: r.rank, look: r.look, mine: r.mine }));
  // The pinned row stands in for your own entry, so the list never repeats it.
  const list = rows.filter((r) => !r.mine && (podium.length < 3 || r.rank > 3));
  return (
    <>
      {header}
      {podium.length === 3 && <Podium entries={entries} still={still} />}
      {ownRow}
      {own.private && (
        <Pressable accessibilityRole="link" onPress={() => router.push("/profile/standings")} style={styles.hidden}>
          <Icon name="hide" size={20} color={color.textSecondary} />
          <T variant="subtitle" tone="textSecondary" style={styles.grow}>You’re hidden from {scope === "local" ? "Local" : "National"} standings. <T variant="subtitle" tone="textAccent">Change in Settings</T></T>
        </Pressable>
      )}
      {join}
      <View>
        {list.map((r) => <Row key={r.rank} row={r} onOpen={() => router.push({ pathname: "/players/[name]", params: { name: r.name } })} />)}
      </View>
      {view!.next && <Button variant="secondary" label="Show more" loading={more} onPress={loadMore} />}
      {view!.provisional && <T variant="captionStrong" tone="textTertiary" align="center">Places are provisional until the round is reviewed.</T>}
    </>
  );
}

function Row({ row, onOpen }: { row: StandingRow; onOpen: () => void }) {
  const content = (
    <>
      <T variant="cardTitle" tone="textSecondary" align="center" style={styles.rank}>{row.rank}</T>
      <AvatarPortrait size={40} source={{ uri: faceUri(row.look) }} />
      <T variant="cardTitle" numberOfLines={1} style={styles.grow}>{row.name}{row.mine ? "  ·  You" : ""}</T>
      <T variant="level">{points(row.points)}</T>
    </>
  );
  // No chevron and no profile across a block in either direction, and none for yourself (SCOREBOARD-27).
  if (!row.profile)
    return <View style={styles.row} accessible accessibilityLabel={`${row.rank}, ${row.name}, ${row.points} points`}>{content}<View style={styles.chev} /></View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${row.rank}, ${row.name}, ${row.points} points`} accessibilityHint="Opens profile" onPress={onOpen}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
      <Icon name="chevronRight" size={18} color={color.textSecondary} />
    </Pressable>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <View style={styles.center}>{children}</View>;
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
function Offline({ reload }: { reload: () => void }) {
  return <Empty icon="offline" title="Standings can’t refresh" body="Your adventure keeps recording. Places update once you’re online and it’s confirmed." action={{ label: "Try again", onPress: reload, secondary: true }} />;
}

const styles = StyleSheet.create({
  header: { gap: 4, marginTop: 6 },
  area: { flexShrink:1, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 36 },
  shrink: { flexShrink: 1 },
  grow: { flex: 1 },
  own: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: color.accent + "66", backgroundColor: color.surfaceRaised },
  rank: { width: 34 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  chev: { width: 18 },
  pressed: { opacity: 0.65 },
  hidden: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  join: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  empty: { alignItems: "center", gap: 10, paddingVertical: 28, paddingHorizontal: 10 },
  action: { alignSelf: "stretch", marginTop: 8 },
  center: { padding: 40, alignItems: "center" },
  result: { alignItems: "center", gap: 6, paddingVertical: 28, borderRadius: 22, backgroundColor: color.surfaceRaised },
});
