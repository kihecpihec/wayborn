// Map standing peek (owner request, 18 December 2026): tapping the level chip on the Map shows the rival just above you,
// your own place and the rival just below, with the points between you. Read fresh each time; a failed read shows no
// rival and no guessed place. Built from the shared standings pieces; no approved OpenPencil frame yet.
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { SheetFrame } from "../economy/SheetFrame";
import { faceUri } from "../avatar/spriteUris";
import { AppText as T, AvatarPortrait, Button, TextAction, color } from "../ui";
import { points } from "../competition/pieces";
import { scoreboardApi } from "./api";
import { countryName, nearbyStandings, ownLine, panelState, roundLine, type Nearby } from "./model";
import type { OwnStanding, StandingRow, StandingsView } from "./types";

type Peek =
  | { kind: "offline" }
  | { kind: "empty"; title: string; body: string }
  | { kind: "board"; label: string; round: string; own: OwnStanding; detail: string; near: Nearby };

const MAX_PAGES = 8;

export function StandingPeek() {
  const account = useAccountId();
  const api = useMemo(() => scoreboardApi(account), [account]);
  const router = useRouter();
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
          set({ kind: "board", label, round: roundLine(view), own: view.own!, detail: ownLine(view.own!, local ? "local" : "national", state === "suppressed").detail, near });
      })();
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- an explicit retry restarts the focused request
    }, [api, attempt]),
  );

  const openFrontier = () => {
    router.back();
    router.push("/frontier");
  };

  return (
    <SheetFrame testID="standing-peek">
      <T variant="title">Your standing</T>
      {peek === undefined ? (
        <View style={styles.center}><ActivityIndicator color={color.accent} /></View>
      ) : peek.kind === "offline" ? (
        <>
          <T tone="textSecondary">Standings can’t refresh right now. Your adventures still save.</T>
          <Button variant="secondary" label="Try again" onPress={() => retry((n) => n + 1)} />
        </>
      ) : peek.kind === "empty" ? (
        <>
          <T variant="cardTitle">{peek.title}</T>
          <T tone="textSecondary">{peek.body}</T>
        </>
      ) : (
        <>
          <T tone="textSecondary" testID="standing-peek-area">{[peek.label, peek.round].filter(Boolean).join("  ·  ")}</T>
          <View style={styles.rows}>
            {peek.near.above && (
              <Rival row={peek.near.above.row} note={`${points(peek.near.above.points)} to pass`} tone="textAccent" testID="standing-peek-above" />
            )}
            <View style={styles.own} accessible accessibilityLabel={`Your place ${peek.near.reference ?? "not set yet"}, ${peek.own.points} points, ${peek.detail}`} testID="standing-peek-own">
              <T variant="level" tone="textAccent" align="center" style={styles.rank}>{peek.near.reference ?? "–"}</T>
              {peek.own.look && <AvatarPortrait size={40} source={{ uri: faceUri(peek.own.look) }} />}
              <View style={styles.grow}>
                <T variant="cardTitle" numberOfLines={1}>{peek.own.name ? `${peek.own.name}  ·  You` : "You"}</T>
                <T variant="subtitle" tone="textSecondary" numberOfLines={1}>{peek.detail}</T>
              </View>
              <T variant="level" tone={peek.own.qualified ? "textSuccess" : "textPrimary"}>{points(peek.own.points)}</T>
            </View>
            {peek.near.below && (
              <Rival row={peek.near.below.row} note={peek.near.below.points > 0 ? `${points(peek.near.below.points)} behind you` : "Level with you"} tone="textSecondary" testID="standing-peek-below" />
            )}
          </View>
        </>
      )}
      <Button label="Open Frontier" icon="flag" onPress={openFrontier} testID="standing-peek-frontier" />
      <View style={styles.center}>
        <TextAction large label="Close" tone="textPrimary" onPress={() => router.back()} />
      </View>
    </SheetFrame>
  );
}

function Rival({ row, note, tone, testID }: { row: StandingRow; note: string; tone: "textAccent" | "textSecondary"; testID: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${row.rank}, ${row.name}, ${row.points} points, ${note}`} testID={testID}>
      <T variant="cardTitle" tone="textSecondary" align="center" style={styles.rank}>{row.rank}</T>
      <AvatarPortrait size={40} source={{ uri: faceUri(row.look) }} />
      <View style={styles.grow}>
        <T variant="cardTitle" numberOfLines={1}>{row.name}</T>
        <T variant="subtitle" tone={tone} numberOfLines={1}>{note}</T>
      </View>
      <T variant="level">{points(row.points)}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", paddingVertical: 4 },
  rows: { gap: 8 },
  grow: { flex: 1 },
  rank: { width: 34 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 12 },
  own: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68, paddingHorizontal: 12, borderRadius: 18,
    borderWidth: 1, borderColor: color.accent + "66", backgroundColor: color.surfaceRaised,
  },
});
