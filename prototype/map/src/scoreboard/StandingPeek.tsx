// Map standing peek (design/journeys S30): tapping the level chip on the Map shows the rival just above you, your own
// place and the rival just below, with the points between you. Read fresh each time; a failed read shows no rival and
// no guessed place. Built from the shared standings pieces.
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useAccountId } from "../AccountContext";
import { SheetFrame } from "../economy/SheetFrame";
import { AppText as T, Button, Icon, TextAction, color, journeys } from "../ui";
import { points } from "../competition/pieces";
import { scoreboardApi } from "./api";
import { countryName, nearbyStandings, ordinal, ownLine, panelState, roundLine, roundParts, type Nearby } from "./model";
import { PinnedPlace, StandingRow as Row } from "./StandingsPieces";
import type { OwnStanding, StandingRow, StandingsView } from "./types";

type Peek =
  | { kind: "offline" }
  | { kind: "empty"; title: string; body: string }
  | { kind: "board"; label: string; round: string; left: string | null; own: OwnStanding; detail: string; near: Nearby };

const MAX_PAGES = 8;

export function StandingPeek() {
  const account = useAccountId();
  const api = useMemo(() => scoreboardApi(account), [account]);
  const router = useRouter();
  const openTab = useOpenTab();
  const [peek, set] = useState<Peek | undefined>();
  const [attempt, retry] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      void (async () => {
        const settings = await api.settings();
        if (!settings) return live && set({ kind: "offline" });
        if (!settings.country || !settings.supported.includes(settings.country))
          return live && set({ kind: "empty", title: "Standings aren’t open here yet", body: "Your captures still count on your map. Choose your area in Settings › Standings." });
        const local = !!settings.municipality;
        const target = local ? settings.municipality! : settings.country;
        let view: StandingsView | null = await api.view(target);
        const state = panelState(view);
        if (!view || state === "offline") return live && set({ kind: "offline" });
        if (state !== "board" && state !== "suppressed" && state !== "released")
          return live && set({
            kind: "empty",
            title: state === "no_round" || state === "scheduled" ? "The next round starts soon" : state === "cancelled" ? "This round was cancelled" : "Standings are updating",
            body: roundLine(view) || "Open Frontier for the full board.",
          });
        // Page on until the rival below you appears (or the board ends).
        let rows: StandingRow[] = [...(view.podium ?? []).filter((p) => !(view!.rows ?? []).some((r) => r.rank === p.rank)), ...(view.rows ?? [])];
        let near = nearbyStandings(view.own!, rows);
        for (let page = 1; !near.complete && near.reference !== null && view?.next && page < MAX_PAGES; page++) {
          const next: StandingsView | null = await api.view(target, view.next, view.competition?.id);
          if (!next || next.status !== "ok") break;
          rows = [...rows, ...(next.rows ?? [])];
          view = { ...view, next: next.next };
          near = nearbyStandings(view.own!, rows);
        }
        const label = local ? (view.scope?.label ?? settings.municipalityLabel ?? "Your municipality") : countryName(settings.country);
        if (live)
          set({ kind: "board", label, ...roundParts(view), own: view.own!, detail: ownLine(view.own!, local ? "local" : "national", state === "suppressed").detail, near });
      })();
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- an explicit retry restarts the focused request
    }, [api, attempt]),
  );

  const openFrontier = () => openTab("/frontier");

  if (peek?.kind === "board") return <Board peek={peek} open={openFrontier} close={() => router.back()} />;
  // S32: a failed read says so plainly and offers another try; no rival and no guessed place.
  return (
    <SheetFrame testID="standing-peek" surface={journeys.actionSheet}>
      <View style={styles.board}>
        {peek === undefined ? (
          <View style={styles.loading}><ActivityIndicator color={color.success} /></View>
        ) : (
          <View style={styles.stateIcon}>
            <Icon name={peek.kind === "offline" ? "offline" : "clock"} size={32} color={journeys.lavender} />
          </View>
        )}
        <T variant="peekWordmark" accessibilityRole="header" style={styles.stateTitle}>Your standing</T>
        <View style={styles.stateLine}>
          <T variant="explanation" tone="textSecondary">
            {peek === undefined
              ? "Loading your place…"
              : peek.kind === "offline"
                ? "We couldn’t refresh your place. Your adventures still save."
                : `${peek.title}. ${peek.body}`}
          </T>
        </View>
        {peek?.kind === "offline" ? (
          <Button variant="tonal" label="Try again" onPress={() => retry((n) => n + 1)} style={styles.retry} />
        ) : null}
        <Button variant="mint" label="Open Frontier" onPress={openFrontier} testID="standing-peek-frontier"
          style={peek?.kind === "offline" ? styles.openAfterRetry : styles.openShort} />
        <View style={styles.close}>
          <TextAction large label="Close" tone="textPrimary" onPress={() => router.back()} />
        </View>
      </View>
    </SheetFrame>
  );
}

/** What the title promises: the podium from 4th, the next place above it, or the lead. */
function headline(own: OwnStanding, reference: number | null, detail: string): string {
  if (own.rank == null || reference == null) return detail;
  if (own.rank === 1) return "You lead";
  const gap = own.gap ?? 1;
  const pts = `${gap} ${gap === 1 ? "pt" : "pts"}`;
  return own.rank === 4 ? `${pts} to the podium` : `${pts} to take ${ordinal(own.rank - 1)}`;
}

function Board({ peek, open, close }: { peek: Extract<Peek, { kind: "board" }>; open: () => void; close: () => void }) {
  const { own, near } = peek;
  const progress = own.rank != null && own.rank > 1 && own.gap != null && own.points + own.gap > 0 ? own.points / (own.points + own.gap) : null;
  return (
    <SheetFrame testID="standing-peek" surface={journeys.actionSheet}>
      <View style={styles.board}>
        <View style={styles.kicker}>
          <T variant="sectionLabel" tone="textSuccess" numberOfLines={1} style={styles.grow} testID="standing-peek-area">
            {[peek.label, peek.round].filter(Boolean).join("   /   ")}
          </T>
          {peek.left ? (
            <>
              <Icon name="time" size={15} color={color.accent} />
              <T variant="roundLeft" tone="textAccent">{peek.left}</T>
            </>
          ) : null}
        </View>
        <T variant="peekTitle" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
          {headline(own, near.reference, peek.detail)}
        </T>
        <View style={styles.line}>
          {near.above && own.rank != null ? (
            <T variant="explanation" tone="textSecondary" numberOfLines={1}>{`Pass ${near.above.row.name} with ${own.points + near.above.points} points.`}</T>
          ) : null}
        </View>
        {near.above ? (
          <Row testID="standing-peek-above" style={styles.above} rank={near.above.row.rank} name={near.above.row.name} look={near.above.row.look}
            points={near.above.row.points} detail={`${ordinal(near.above.row.rank)} place`} detailTone="textAccent" note={`${points(near.above.points)} to pass`} />
        ) : null}
        <PinnedPlace
          testID="standing-peek-own"
          rank={near.reference != null ? String(near.reference) : "–"}
          name={own.name ?? "You"}
          look={own.look}
          line={peek.detail}
          points={own.points}
          progress={progress}
          accessibilityLabel={`Your place ${near.reference ?? "not set yet"}, ${own.points} points, ${peek.detail}`}
          style={near.above ? styles.pinned : styles.pinnedFirst}
        />
        {near.below ? (
          <Row testID="standing-peek-below" style={styles.below} rank={near.below.row.rank} name={near.below.row.name} look={near.below.row.look}
            points={near.below.row.points} detail={near.below.points > 0 ? `${points(near.below.points)} behind you` : "Level with you"} />
        ) : null}
        <Button variant="mint" label="Open Frontier" onPress={open} testID="standing-peek-frontier" style={near.below ? styles.open : styles.openShort} />
        <View style={styles.close}>
          <TextAction large label="Close" tone="textPrimary" onPress={close} />
        </View>
      </View>
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", paddingVertical: 4 },
  grow: { flex: 1 },
  // S30, from the sheet's top at 256: the kicker at 291, the title at 317, the line at 367, the rival at 408, your card
  // at 482, the next rival at 582, Open Frontier at 684 and Close at 753.
  board: { marginTop: -1, marginBottom: 9 },
  kicker: { height: 18, flexDirection: "row", alignItems: "center", gap: 6 },
  title: { marginTop: 8, height: 46, marginLeft: 2 },
  line: { marginTop: 4, height: 24, marginHorizontal: 2, justifyContent: "center" },
  above: { marginTop: 17 },
  pinned: { marginTop: 14 },
  pinnedFirst: { marginTop: 17 },
  below: { marginTop: 12 },
  open: { marginTop: 42, minHeight: 55 },
  openShort: { marginTop: 28, minHeight: 55 },
  close: { marginTop: 14, alignItems: "center", height: 48, justifyContent: "center" },
  // S32, from the sheet's top at 381: the symbol at 425, the title at 478, the line at 530, Try again at 606.
  loading: { marginTop: 8, height: 32, alignItems: "flex-start", justifyContent: "center", marginLeft: 4 },
  stateIcon: { marginTop: 8, marginLeft: 4, height: 32 },
  stateTitle: { marginTop: 21, height: 44, marginLeft: 2 },
  stateLine: { marginTop: 8, minHeight: 63, marginHorizontal: 2, justifyContent: "center" },
  retry: { marginTop: 13, minHeight: 55 },
  openAfterRetry: { marginTop: 23, minHeight: 55 },
});
