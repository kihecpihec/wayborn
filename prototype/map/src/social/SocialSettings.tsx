// Alert preferences control delivery on this phone. The inbox retains all events (design/simplicity 62 and 63).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, FlatRow, Icon, InfoNotice, LandscapeHero, Rule, Segmented, SwitchRow, TextAction, LoadingText, color, haptics, journeys } from "../ui";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { deviceUtcOffset } from "./model";
import { Notice, OfflineNotice, PlayerPortrait, confirmUnblock } from "./parts";
import { usePush } from "./PushProvider";
import { openSystemSettings, pushSupported } from "./push";
import { TimeField } from "./TimeField";
import { useLoad, useSocial } from "./SocialProvider";
import { useGuild } from "../guild/GuildProvider";
import type { Audience, NotificationPrefs } from "./types";

export function NotificationsScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.prefs(), "prefs");
  const [edited, setPrefs] = useState<NotificationPrefs | null>(null);
  const prefs = edited ?? view.data;
  const [error, setError] = useState("");
  const save = async (next: NotificationPrefs) => {
    const before = prefs;
    setPrefs(next);
    const result = await api.setPrefs({ ...next, utcOffset: deviceUtcOffset() });
    if (result?.status !== "ok") {
      setPrefs(before === view.data ? null : before);
      setError("Can't reach Wayborn. Your choice was not saved.");
    } else setError("");
  };
  const guildApi = useGuild().api;
  // Guild news is its own server call so a phone without it can still save everything else.
  const saveGuild = async (guild: boolean) => {
    const before = prefs;
    if (!before) return;
    setPrefs({ ...before, guild });
    const result = await guildApi.setGuildAlerts(guild);
    if (result?.status !== "ok") {
      setPrefs(before === view.data ? null : before);
      setError("Can't reach Wayborn. Your choice was not saved.");
    } else setError("");
  };
  // NOTIFY-13: season start alerts, saved the same way.
  const saveFrontier = async (frontier: boolean) => {
    const before = prefs;
    if (!before) return;
    setPrefs({ ...before, frontier });
    const result = await api.setFrontierAlerts(frontier);
    if (result?.status !== "ok") {
      setPrefs(before === view.data ? null : before);
      setError("Can't reach Wayborn. Your choice was not saved.");
    } else setError("");
  };
  const push = usePush();
  const [asking, setAsking] = useState(false);
  const turnOn = async () => {
    setAsking(true);
    await push.ask();
    setAsking(false);
  };
  return (
    <PushedScreen place="camp" title="Notifications" testID="notifications-screen" onBack={() => router.back()}>
      {view.status === "offline" && !prefs ? <OfflineNotice what="your notification choices" retry={() => void view.reload()} /> : null}
      {prefs ? (
        <>
          {!pushSupported ? (
            <Notice title="Alerts require the iPhone app" body="Your preferences are saved for your iPhone." />
          ) : push.permission === "undetermined" ? (
            <Notice title="Get alerts on this iPhone" body="Wayborn tells you when ground changes hands, a friend asks to connect or your guild has news. Alerts hide names and places." action={{ label: asking ? "Asking…" : "Turn on alerts", onPress: () => void turnOn(), icon: "bell" }} />
          ) : push.permission === "denied" ? (
            <Notice title="Alerts are off in iPhone Settings" body="Your inbox is still complete. To get alerts, allow notifications for Wayborn in Settings." action={{ label: "Open Settings", onPress: openSystemSettings, icon: "settings" }} />
          ) : !push.ready ? (
            <Notice title="Alerts aren’t ready on this iPhone" body="Check your connection and try again. Your inbox is still available." action={{label:"Retry",onPress:()=>void push.refresh()}} />
) : null}
          <View style={styles.allow}>
            <SwitchRow testID="pref-push" title="Allow notifications" detail="Inbox works with alerts off" value={prefs.push} onChange={(push) => void save({ ...prefs, push })} />
          </View>
          <Rule style={styles.allowRule} />
          <View style={styles.kinds}>
            <SwitchRow testID="pref-territory" title="Territory changes" value={prefs.territory} onChange={(territory) => void save({ ...prefs, territory })} />
            <SwitchRow testID="pref-friends" title="Friend requests" value={prefs.friends} onChange={(friends) => void save({ ...prefs, friends })} />
            <SwitchRow testID="pref-guild" title="Guild news" value={prefs.guild ?? true} onChange={(guild) => void saveGuild(guild)} />
            {/* design/journeys FS04 */}
            <SwitchRow testID="pref-frontier" title="Frontier" detail="When a new season starts" value={prefs.frontier ?? true} onChange={(frontier) => void saveFrontier(frontier)} />
            <SwitchRow testID="pref-quiet" title="Quiet hours" value={prefs.quiet} onChange={(quiet) => void save({ ...prefs, quiet })} />
          </View>
          {prefs.quiet ? (
            <View style={styles.quiet}>
              <TimeField testID="quiet-from" label="From" minutes={prefs.quietStart} onChange={(quietStart) => void save({ ...prefs, quietStart })} />
              <TimeField testID="quiet-until" label="Until" minutes={prefs.quietEnd} onChange={(quietEnd) => void save({ ...prefs, quietEnd })} />
            </View>
          ) : null}
          <View style={prefs.quiet ? styles.helpAfterQuiet : styles.help}>
            <FlatRow ruled icon="help" title="How alerts work" height={56} testID="alerts-help" onPress={() => router.push("/profile/notifications-help")} />
          </View>
          {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
        </>
      ) : null}
      {view.status === "loading" ? <LoadingText /> : null}
    </PushedScreen>
  );
}

/** design/journeys K08: what the inbox, this device and quiet hours each do. */
export function AlertsHelpScreen() {
  const router = useRouter();
  const blocks = [
    { title: "In your inbox", line: "Territory changes, friend requests and guild news stay in the inbox even when alerts are off.", box: 84 },
    { title: "On this device", line: "Allow notifications in system Settings. Delivery depends on your connection and device settings.", box: 94 },
    { title: "Quiet hours", line: "Quiet hours affect alerts. You can still open your inbox at any time.", box: 84 },
  ];
  return (
    <PushedScreen place="camp" title="How alerts work" testID="alerts-help-screen" onBack={() => router.back()}>
      <View>
        {blocks.map((block, index) => (
          <View key={block.title} style={index === 0 ? styles.alertsFirst : index === 1 ? styles.alertsNext : styles.alertsLast}>
            <AppText variant="blockHeading" accessibilityRole="header" style={styles.alertsHead}>{block.title}</AppText>
            <View style={[styles.alertsText, index === 1 && styles.alertsTextNext, index === 2 && styles.alertsTextLast, { minHeight: block.box }]}>
              <AppText variant="explanation" tone="textSecondary" style={styles.alertsLines}>{block.line}</AppText>
            </View>
          </View>
        ))}
      </View>
    </PushedScreen>
  );
}

export function BlockedScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.blocked(), "blocked");
  const [error, setError] = useState("");
  const unblock = async (name: string) => {
    if (!(await confirmUnblock(name))) return;
    setError((await api.unblock(name))?.status === "ok" ? "" : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  return (
    <PushedScreen place="camp" title="Blocked players" testID="blocked-screen" onBack={() => router.back()}>
      <LandscapeHero source={BACKDROP_STILLS.hollow} height={215} fadeTop={81.7} fadeBottom={107.5}>
        <View style={styles.privacy} accessible accessibilityRole="image" accessibilityLabel="Privacy">
          <Icon name="shield" size={34} color={color.textSecondary} />
        </View>
      </LandscapeHero>
      {view.status === "offline" && !view.data ? <OfflineNotice what="blocked players" retry={() => void view.reload()} /> : null}
      {view.data && view.data.length === 0 ? <Notice title="Nobody is blocked" body="Blocked players can't find you, see your shared activity or send requests. They are never told." /> : null}
      {view.data && view.data.length > 0 ? (
        <>
          <View style={styles.blockedRows}>
            {view.data.map((blocked) => (
              <FlatRow key={blocked.name} ruled small height={80} title={blocked.name} chevron={false}
                leading={<PlayerPortrait look={blocked.look} well={journeys.rule} />}
                trailing={<View style={styles.unblock}><TextAction compact label="Unblock" accessibilityLabel={`Unblock ${blocked.name}`} onPress={() => void unblock(blocked.name)} /></View>} />
            ))}
          </View>
          <View style={styles.blockedNote}>
            <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
              Blocked players can’t see your profile or shared activities. Published standings still show both places.
            </AppText>
          </View>
        </>
      ) : null}
      {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
    </PushedScreen>
  );
}

// Activity sharing (D25 amendment): the default for adventures confirmed from now on. Friends for new players; a player
// who existed before it keeps Private until they choose. It never changes an adventure that already exists: each one
// can still be shared or hidden from its own screen (design/journeys 63).
const OPTIONS: { value: Audience; label: string; testID: string }[] = [
  { value: "friends", label: "Friends", testID: "sharing-friends" },
  { value: "private", label: "Private", testID: "sharing-private" },
];

// design/journeys 63 "Shared silhouette": an illustration of the zone shape friends see (no player's data).
const SILHOUETTE: readonly [number, number, number][] = [
  [80.6, 12, 165.2], [57, 23.8, 224.2], [92.4, 35.6, 188.8], [68.8, 47.4, 236], [45.2, 59.2, 259.6],
  [80.6, 71, 200.6], [57, 82.8, 188.8], [80.6, 94.6, 141.6], [57, 106.4, 106.2], [80.6, 118.2, 82.6],
];

export function ActivitySharingScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.sharingPrefs(), "sharing-prefs");
  const [edited, setEdited] = useState<Audience | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const current = edited ?? view.data?.audience ?? null;
  const choose = async (next: Audience) => {
    if (saving || next === current) return;
    haptics.selection();
    setSaving(true);
    const result = await api.setSharingPrefs(next);
    if (result?.status === "ok" && result.audience === next) {
      setEdited(next);
      setError("");
    } else {
      setEdited(null);
      await view.reset();
      setError("Couldn’t confirm the change. Check your sharing choice.");
    }
    setSaving(false);
  };
  return (
    <PushedScreen place="camp" title="Activity sharing" testID="sharing-screen" onBack={() => router.back()}>
      {view.status === "loading" && <AppText tone="textSecondary">Checking your sharing choice…</AppText>}
      {view.status === "offline" && !current ? <OfflineNotice what="your sharing choice" retry={() => void view.reload()} /> : null}
      {current ? (
        <>
          <View style={styles.heading}>
            <BlockHead title="New adventures" />
          </View>
          <View style={styles.choices}>
            <Segmented role="radio" label="New adventures" options={OPTIONS} value={current} onChange={(next) => void choose(next)} />
          </View>
          {current === "friends" ? (
            <View style={styles.silhouette} accessible accessibilityRole="image" accessibilityLabel="A shared zone shape">
              {SILHOUETTE.map(([left, top, width]) => <View key={top} style={[styles.band, { left, top, width }]} />)}
            </View>
          ) : null}
          <View style={current === "friends" ? styles.explain : styles.explainAlone}>
            <AppText variant="explanation" tone="textSecondary" style={styles.lines}>
              {current === "friends"
                ? "Friends can see shared summaries, including time, distance, places and zone shapes. Blocked players can’t see these summaries."
                : "New adventures are visible only to you. You can share one later."}
            </AppText>
          </View>
          {view.data?.audience === "private" && !view.data.chosen && !edited && (
            <AppText variant="explanation" tone="textSecondary" style={styles.lines}>You joined before automatic sharing, so yours stays private unless you change it.</AppText>
          )}
          <View style={styles.privateNote}>
            <InfoNotice icon="lock" iconColor={color.textPrimary} minHeight={90} text="Routes and live locations stay private. Earlier adventures keep their settings." />
          </View>
          {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
        </>
      ) : null}
    </PushedScreen>
  );
}

// Positions from design/journeys 62, 63 and K04 (screen y; the body starts at 111, 10 apart).
const styles = StyleSheet.create({
  allow: { marginTop: 23 },
  allowRule: { marginTop: 19 },
  kinds: { marginTop: 15, gap: 26 },
  quiet: { marginTop: 16 },
  help: { marginTop: 33 },
  helpAfterQuiet: { marginTop: 33 },
  // design/journeys K08: headings at 144, 325 and 514; their lines centred in 84, 94 and 84 pt boxes from 190, 375 and 562.
  alertsFirst: { marginTop: 31 },
  alertsNext: { marginTop: 51 },
  alertsLast: { marginTop: 45 },
  alertsHead: { height: 29, lineHeight: 29 },
  alertsText: { marginTop: 17, paddingRight: 2, justifyContent: "center" },
  alertsTextNext: { marginTop: 21 },
  alertsTextLast: { marginTop: 19 },
  alertsLines: { lineHeight: 18 },
  privacy: { position: "absolute", top: 87, alignSelf: "center", width: 66, height: 66, borderRadius: 33, alignItems: "center", justifyContent: "center", backgroundColor: color.background },
  blockedRows: { marginTop: -1 },
  unblock: { marginRight: 1 },
  blockedNote: { marginTop: 9, minHeight: 94, justifyContent: "center" },
  lines: { lineHeight: 18, marginLeft: 2 },
  heading: { marginTop: 33, marginLeft: 2 },
  choices: { marginTop: 11, marginHorizontal: -2 },
  silhouette: { marginTop: 26, height: 142, borderRadius: 17, overflow: "hidden", backgroundColor: journeys.deep },
  band: { position: "absolute", height: 12.1, backgroundColor: color.success },
  explain: { marginTop: 18, minHeight: 104, justifyContent: "center" },
  explainAlone: { marginTop: 18, minHeight: 104, justifyContent: "center" },
  privateNote: { marginTop: 15 },
});
