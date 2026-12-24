// At a guild's door (design/places guild 21 to 25): what anyone may see of it, and how to join. Your own guild lives in its
// hall, so this route takes a member there: one guild, one screen. The server enforces every action.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { FireMessage } from "../activity/FireMessage";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { ActionMenu } from "../social/parts";
import { useLoad } from "../social/SocialProvider";
import { AppText, Button, Icon, LoadingText, haptics, usePlaceTheme, type IconName } from "../ui";
import { requestGuildFocus } from "./guildFocus";
import { useGuild } from "./GuildProvider";
import { heldText, joinMessage, MAX_MEMBERS, OFFLINE_NOTE } from "./model";
import { useGuildReport } from "./parts";
import { UNDER, doorArt, guildGround, streetArt } from "./scenes";
import type { GuildView } from "./types";

type Known = Extract<GuildView, { status: "ok" }>;

export function GuildDetailScreen() {
  const router = useRouter();
  const openTab = useOpenTab();
  const params = useLocalSearchParams<{ id: string; tab?: string; from?: string }>();
  const id = String(params.id);
  const { api, state, refresh } = useGuild();
  const [note, setNote] = useState("");
  const joined = useRef(false);
  const load = useLoad(() => api.view(id), id);
  const view = load.data;
  const ok = view?.status === "ok" ? view : null;
  const member = ok?.member === true;
  const report = useGuildReport(async (reason) => (await api.report(id, reason))?.status === "ok");
  const changed = async () => {
    await Promise.all([load.reload(), refresh()]);
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));
  // A link to your own guild opens its hall, its members or its territory; a new member walks straight into the hall.
  useEffect(() => {
    if (!member) return;
    if (params.tab === "members") return router.replace("/guild/members");
    if (params.tab === "territory") return router.replace("/guild/territory");
    if (!joined.current) requestGuildFocus("about");
    router.dismissTo("/guild");
  }, [member, params.tab, router]);

  const message = note || report.message;
  if (!ok || member) {
    const gone = view?.status === "not_found";
    const offline = load.status === "offline" && !view;
    return (
      <PlaceScreen testID="guild-detail-screen" place="hall" headerPlace="hall" ground={guildGround} contentKey="nobody"
        art={streetArt(gone ? "plot" : offline ? "fog" : "day")} header={<PlaceNavHeader title="Guild" onBack={back} />}>
        {(bottom) => (
          <UnderScene from={UNDER.street} headerEnd={100} bottom={bottom}>
            {gone ? (
              <FireMessage title="Guild not available" line="This guild is gone, or you can no longer see it." style={styles.message}
                action={<Button label="Back to Guild" onPress={() => openTab("/guild")} />} />
            ) : offline ? (
              <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load this guild." style={styles.message}
                action={<Button icon="retry" label="Try again" onPress={() => void load.reload()} />} />
            ) : <View style={styles.loading}><LoadingText /></View>}
          </UnderScene>
        )}
      </PlaceScreen>
    );
  }
  const g = ok.guild;
  const own = state?.guild ?? null;
  const pending = state?.pending.find((p) => p.guild.id === g.id);
  const requested = !own && (ok.requested || !!pending);
  const cancel = async () => {
    if (!pending) return;
    setNote((await api.cancelRequest(pending.requestId)) ? "Request cancelled." : OFFLINE_NOTE);
    await changed();
  };
  return (
    <PlaceScreen testID="guild-detail-screen" place="hall" headerPlace="hall" ground={guildGround} contentKey={requested ? "asked" : "door"}
      art={doorArt(g.emblem, requested ? "letter" : g.policy === "open" && !own ? "open" : "closed")}
      header={<PlaceNavHeader title={g.name} playerName onBack={back} accessory={
        <ActionMenu filled label="Guild options" title={g.name} testID="guild-detail-menu" items={[{ label: "Report guild", icon: "flag", onPress: () => report.start() }]} />
      } />}>
      {(bottom) => (
        <UnderScene from={UNDER.door} headerEnd={100} bottom={bottom}>
          {requested ? (
            <FireMessage pixel testID="guild-request-sent" title="Request sent" line="A leader or officer can approve your request. You can still compete in Frontier." style={styles.message}
              action={<Button variant="secondary" label="Cancel request" disabled={!pending} onPress={() => void cancel()} testID="guild-cancel-request" />} />
          ) : (
            <>
              <AppText variant="gearLine" align="center" style={styles.motto}>{g.description || "No description yet."}</AppText>
              <Totals items={[{ value: String(g.members), label: g.members === 1 ? "Member" : "Members" }, { value: heldText(g.areaM2), label: "Territory" }]} />
              {own ? (
                <>
                  <DoorNote icon="shield" title={`You’re a member of ${own.name}`} line="You can only belong to one guild at a time." style={styles.noteUnderTotals} />
                  <Button variant="secondary" testID="guild-back" label={params.from === "profile" ? "Back to profile" : "Back"} icon={params.from === "profile" ? "person" : "back"} onPress={back} style={styles.action} />
                </>
              ) : <Join view={ok} waitMs={state?.waitMs ?? 0} setNote={setNote} onChanged={changed} onJoined={() => { joined.current = true; }} />}
            </>
          )}
          {message && !(requested && message === joinMessage("requested")) ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" align="center" style={styles.notice}>{message}</AppText> : null}
          {report.picker}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const SPECS = [["walker", "Walkers", "Walker"], ["runner", "Runners", "Runner"], ["cyclist", "Cyclists", "Cyclist"]] as const;
/** Who travels how, for the door and the About sheet. */
export const travelMix = (g: Known["guild"]) => SPECS.map(([key, many, one]) => ({ value: String(g.mix[key]), label: g.mix[key] === 1 ? one : many }));

export function Totals({ items }: { items: readonly { value: string; label: string }[] }) {
  return (
    <View style={styles.totals}>
      {items.map(({ value, label }) => (
        <View key={label} style={styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
          <AppText variant="campTotal" align="center" numberOfLines={1}>{value}</AppText>
          <AppText variant="adventureUnit" tone="textSecondary" align="center" numberOfLines={1}>{label}</AppText>
        </View>
      ))}
    </View>
  );
}

/** How joining works, or why you can't. */
export function DoorNote({ icon, title, line, style }: { icon: IconName; title: string; line: string; style?: object }) {
  const place = usePlaceTheme()!;
  return (
    <View accessible accessibilityLabel={`${title}. ${line}`} style={[styles.note, { backgroundColor: place.surface }, style]}>
      <Icon name={icon} size={22} color={place.icon} />
      <View style={styles.noteText}>
        <AppText variant="stubTitle">{title}</AppText>
        <AppText variant="noteLine" tone="textSecondary">{line}</AppText>
      </View>
    </View>
  );
}

/** 21, 22: the door is open to everyone, or a leader or officer answers. */
function Join({ view, waitMs, setNote, onChanged, onJoined }: { view: Known; waitMs: number; setNote: (note: string) => void; onChanged: () => Promise<void>; onJoined: () => void }) {
  const { api } = useGuild();
  const [busy, setBusy] = useState(false);
  const g = view.guild;
  const open = g.policy === "open";
  const full = g.members >= MAX_MEMBERS;
  const request = async () => {
    setBusy(true);
    const result = await api.request(g.id);
    if (!result) setNote(OFFLINE_NOTE);
    else {
      setNote(joinMessage(result.status, waitMs));
      if (result.status === "joined") {
        haptics.confirmed();
        onJoined();
      }
    }
    await onChanged();
    setBusy(false);
  };
  return (
    <>
      <Totals items={travelMix(g)} />
      <DoorNote icon={open ? "doorOpen" : "shieldCheck"} title={open ? "Open to all" : "By request"} line={open ? "Anyone can join right away." : "A leader or officer reviews your request."} style={styles.joining} />
      {full || waitMs > 0 ? <AppText variant="adventureWhen" tone="textSecondary" align="center" style={styles.why}>{full ? "This guild is full." : joinMessage("wait", waitMs)}</AppText> : null}
      <Button testID="guild-join" label={open ? "Join guild" : "Request to join"} icon="personAdd" disabled={waitMs > 0 || full} loading={busy} onPress={() => void request()}
        style={full || waitMs > 0 ? styles.actionAfterWhy : styles.action} />
    </>
  );
}

// The frame's y: the line 358, the totals 394, who travels how 454, how joining works 518 (66 high), the action 606.
const styles = StyleSheet.create({
  message: { marginHorizontal: -20, paddingTop: 18 },
  loading: { marginTop: 24, alignItems: "center" },
  motto: { marginTop: 14 },
  totals: { flexDirection: "row", marginTop: 15 },
  total: { flex: 1, gap: 1 },
  note: { minHeight: 66, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 14 },
  noteText: { flex: 1, gap: 2 },
  joining: { marginTop: 18 },
  noteUnderTotals: { marginTop: 22 },
  why: { marginTop: 14 },
  action: { marginTop: 22 },
  actionAfterWhy: { marginTop: 12 },
  notice: { marginTop: 16 },
});
