// The private journal by the fire (design/places activity 01 to 05, 07 to 10): one adventure at a time, newest first. The
// arrows and a swipe go through them; All adventures has the whole list. The active adventure is not shown here: the
// banner above the tab bar has it (NAV-03, NAV-06).
import { useMemo, useState, type ReactNode } from "react";
import { PanResponder, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLargeText, useSceneScale, type PlaceBottom } from "../places/PlaceScreen";
import { Timeline, dayTime } from "../adventure/Timeline";
import { timingWords } from "../adventure/timing";
import { useSync } from "../SyncProvider";
import { useWalkSession } from "../WalkSession";
import { AppText, Button, Figures, Icon, LoadingText, Tap, color, haptics, layout, usePlaceTheme } from "../ui";
import { AdventureSky } from "./AdventureSky";
import { Campfire, HEADER_END, You } from "./Campfire";
import { FireMessage, FireNotice } from "./FireMessage";
import { journalWhen } from "./journalStatus";
import { useJournal, useJournalIds, type JournalEntry } from "./useJournal";

const SWIPE = 48;
/** The large text frame shows only the fire. */
const LARGE_LIFT = 144;
/** A lower sky still holds the route. */
const MOST_LIFT = 96;
/** Header, the words under the fire and the tab bar, in points. */
const AROUND_SCENE = 100 + 330 + 83;
/** The All adventures row, which may wait under the banner. */
const LIST_ROW = 52;

/** On a phone too short for the frame the fire moves up, so the adventure's button stays in view. */
function useLift(large: boolean, banner: number) {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const scale = useSceneScale();
  if (large) return LARGE_LIFT;
  const missing = (516 - HEADER_END) * scale - (height - top - AROUND_SCENE - (banner ? banner - LIST_ROW : 0));
  return Math.min(MOST_LIFT, Math.max(0, Math.ceil(missing / scale / 3) * 3));
}

export function Journal({ bottom }: { bottom: PlaceBottom }) {
  const router = useRouter();
  const { walks } = useWalkSession();
  const ids = useJournalIds();
  const large = useLargeText();
  const lift = useLift(large, bottom.banner);
  // The chosen adventure, or the newest one while none was chosen.
  const [chosen, choose] = useState<string | null>(null);
  const at = Math.max(0, chosen ? ids.indexOf(chosen) : 0);
  const [entry] = useJournal(ids.slice(at, at + 1));
  const go = (to: number) => {
    if (to < 0 || to >= ids.length) return;
    haptics.selection();
    choose(to === 0 ? null : ids[to]);
  };
  const older = () => go(at + 1);
  const newer = () => go(at - 1);
  const swipe = useMemo(
    () => PanResponder.create({
      // Only a clearly sideways drag; everything else scrolls the page.
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 14 && Math.abs(dx) > 2 * Math.abs(dy),
      onPanResponderRelease: (_, { dx }) => {
        const to = dx > SWIPE ? at + 1 : dx < -SWIPE ? at - 1 : at;
        if (to === at || to < 0 || to >= ids.length) return;
        haptics.selection();
        choose(to === 0 ? null : ids[to]);
      },
    }),
    [at, ids],
  );
  const loading = walks.status === "loading";
  const empty = !loading && walks.status !== "failed" && !walks.refreshFailed && !ids.length;
  const foot = { paddingBottom: bottom.inset + bottom.banner + 12 };

  if (!entry)
    return (
      <View style={foot} testID="journal">
        <Campfire fire={empty ? "cold" : "solo"} lift={lift}><You cold={empty} withPet={!empty} /></Campfire>
        {empty ? (
          <FireMessage pixel title="No adventures yet" line="Start on the map. Every saved adventure will appear here."
            action={<Button icon="map" label="Go to map" onPress={() => router.navigate("/")} />} />
        ) : null}
        {loading ? <View style={styles.loading}><LoadingText>Opening saved adventures…</LoadingText></View> : null}
        <View style={styles.troubles}><Troubles /></View>
      </View>
    );
  return (
    <View style={foot} testID="journal" {...swipe.panHandlers}>
      <Campfire fire="solo" lift={lift}>
        {large ? null : <AdventureSky entry={entry} lift={lift} />}
        <You />
      </Campfire>
      <Adventure entry={entry} large={large} position={{ at, of: ids.length }} older={older} newer={newer} />
    </View>
  );
}

function Adventure({ entry, large, position: { at, of }, older, newer }: {
  entry: JournalEntry; large: boolean; position: { at: number; of: number }; older: () => void; newer: () => void;
}) {
  const router = useRouter();
  const sync = useSync();
  const { status, title } = entry;
  const when = entry.pending ? "Saved on this device" : journalWhen(entry.at);
  const state = <AppText variant="adventureWhen" tone={status.tone === "textSuccess" ? "textAccent" : status.tone}>{status.state === "browser" ? "Not synced" : status.label}</AppText>;
  const clock = entry.timing && timingWords(entry.timing);
  const totals = [
    { value: entry.distance ?? "–", label: "Distance" },
    entry.rate,
    entry.ground,
  ];
  const open = () => router.push({ pathname: "/adventure/[id]", params: { id: entry.id } });
  const canSync = sync.snapshot.availability !== "unavailable" && ["waiting", "offline", "retrying", "uploading"].includes(status.state);
  const syncing = sync.snapshot.running;
  const actions = canSync ? (
    <View style={styles.actions}>
      <Button testID="sync-now" icon="retry" label={syncing ? "Syncing…" : "Sync now"} disabled={syncing} onPress={() => sync.trigger("manual")} style={[styles.button, styles.sync]} />
      <Button testID="open-adventure" variant="secondary" label="Open" accessibilityLabel={`Open ${title}`} onPress={open} style={[styles.button, styles.open]} />
    </View>
  ) : (
    <Button testID="open-adventure" label="Open adventure" onPress={open} style={styles.button} />
  );
  const heading = `${title}, ${when}, ${status.label}. ${at + 1} of ${of}`;
  return (
    <View style={[styles.adventure, large && styles.adventureLarge]} testID="journal-adventure">
      {large ? (
        <>
          <View accessible accessibilityRole="header" accessibilityLabel={heading}>
            <AppText variant="outingTitle">{title}</AppText>
            <AppText variant="adventureWhen" tone="textSecondary" style={styles.when}>{when}{"  "}{state}</AppText>
          </View>
          <View style={styles.largeTotals}>
            {[...(entry.timing && clock ? [
              { value: dayTime(entry.timing.startedAt), label: "Start" }, { value: dayTime(entry.timing.endedAt), label: "End" },
              { value: clock.value, label: entry.timing.activeSeconds === null ? "Total time" : "Active time" },
            ] : []), ...totals].map(({ value, label }) => (
              <View key={label} style={styles.largeTotal} accessible accessibilityLabel={`${label}: ${value}`}>
                <AppText variant="adventureWhen" tone="textSecondary" style={styles.grow}>{label}</AppText>
                <AppText variant="rowLabel">{value}</AppText>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={styles.pager}>
            <Step to="older" disabled={at + 1 >= of} onPress={older} />
            <View style={styles.name} accessible accessibilityRole="header" accessibilityLabel={heading} accessibilityLiveRegion="polite">
              <AppText variant="outingTitle" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{title}</AppText>
              <AppText variant="adventureWhen" tone="textSecondary" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.when}>{when}{"  "}{state}</AppText>
            </View>
            <Step to="newer" disabled={at === 0} onPress={newer} />
          </View>
          {entry.timing ? <View style={styles.timeline}><Timeline timing={entry.timing} /></View> : null}
          <View style={styles.totals}><Figures items={totals} /></View>
        </>
      )}
      <Troubles />
      {actions}
      {large ? (
        <View style={styles.steps}>
          <Step wide to="older" disabled={at + 1 >= of} onPress={older} />
          <Step wide to="newer" disabled={at === 0} onPress={newer} />
        </View>
      ) : null}
      <Tap testID="all-adventures" accessibilityRole="button" accessibilityLabel={`All adventures, ${of}`} onPress={() => { haptics.selection(); router.push("/activity/all"); }} style={styles.all}>
        <Icon name="rules" size={21} color={usePlaceIcon()} />
        <AppText variant="rowLabel" style={styles.grow}>All adventures</AppText>
        <AppText variant="textAction" tone="textSecondary">{of}</AppText>
        <Icon name="chevronRight" size={18} color={useQuiet()} />
      </Tap>
    </View>
  );
}

const usePlaceIcon = () => usePlaceTheme()?.icon ?? color.info;
const useQuiet = () => usePlaceTheme()?.textSecondary ?? color.textSecondary;

/** To the adventure before or after this one. With large text it says so in words. */
function Step({ to, disabled, onPress, wide = false }: { to: "older" | "newer"; disabled: boolean; onPress: () => void; wide?: boolean }) {
  const place = usePlaceTheme();
  const icon = <Icon name={to === "older" ? "back" : "chevronRight"} size={22} color={color.textPrimary} />;
  return (
    <Tap testID={`journal-${to}`} press="control" disabled={disabled} accessibilityRole="button" accessibilityLabel={to === "older" ? "Older adventure" : "Newer adventure"}
      accessibilityState={{ disabled }} onPress={onPress} style={[wide ? styles.wideStep : styles.step, { backgroundColor: place?.surface }, disabled && styles.off]}>
      {to === "older" ? icon : null}
      {wide ? <AppText variant="rowLabel" chrome>{to === "older" ? "Older" : "Newer"}</AppText> : null}
      {to === "newer" ? icon : null}
    </Tap>
  );
}

/** What the player has to try again first. An interrupted adventure is in the banner, as on every tab. */
function Troubles() {
  const { walks, session, saveError, saving, finish } = useWalkSession();
  const sync = useSync();
  const notices: ReactNode[] = [];
  if (saveError !== "" && session.phase !== "finished")
    notices.push(<FireNotice key="save" title="Adventure not fully saved" body={saveError} action={{ label: saving ? "Saving…" : "Retry", onPress: () => void finish() }} />);
  if (walks.status === "failed") notices.push(<FireNotice key="storage" title="Storage unavailable" body={walks.error} action={{ label: "Retry", onPress: () => void walks.retry() }} />);
  if (walks.refreshFailed) notices.push(<FireNotice key="refresh" title="List not refreshed" body={walks.error} action={{ label: "Retry", onPress: () => void walks.refresh() }} />);
  const errors = [walks.error !== "" && !walks.refreshFailed && walks.status !== "failed" ? walks.error : "", sync.snapshot.error].filter(Boolean);
  if (!notices.length && !errors.length) return null;
  return (
    <View style={styles.notices}>
      {notices}
      {errors.map((error) => <AppText key={error} accessibilityRole="alert" tone="textDanger">{error}</AppText>)}
    </View>
  );
}

// design/places map 27: the name, the line from start to flag, the figures, the button and All adventures.
const styles = StyleSheet.create({
  grow: { flex: 1 },
  loading: { paddingTop: 20, alignItems: "center" },
  troubles: { paddingHorizontal: layout.screenMargin, paddingTop: 16 },
  adventure: { paddingTop: 4, paddingHorizontal: layout.screenMargin },
  adventureLarge: { paddingTop: 12 },
  pager: { flexDirection: "row", alignItems: "center", minHeight: 48 },
  name: { flex: 1, paddingHorizontal: 8 },
  when: { marginTop: 2 },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  steps: { flexDirection: "row", gap: 10, marginTop: 10 },
  wideStep: { flex: 1, minHeight: 54, borderRadius: 14, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  off: { opacity: 0.4 },
  timeline: { marginTop: 10 },
  totals: { marginTop: 8, marginHorizontal: -4 },
  largeTotals: { marginTop: 12, gap: 2 },
  largeTotal: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  notices: { gap: 10, marginTop: 10 },
  actions: { flexDirection: "row", gap: 10 },
  button: { marginTop: 10, minHeight: 50 },
  sync: { flex: 1 },
  open: { width: 120 },
  all: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 48, marginTop: 8 },
});
