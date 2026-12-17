// Alert preferences control delivery on this phone. The inbox retains all events (design/simplicity 62 and 63).
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, FlatRow, Icon, ListGroup, Rule, color, haptics } from "../ui";
import { deviceUtcOffset } from "./model";
import { Notice, OfflineNotice, PlayerRow } from "./parts";
import { usePush } from "./PushProvider";
import { openSystemSettings, pushSupported } from "./push";
import { TimeField } from "./TimeField";
import { useLoad, useSocial } from "./SocialProvider";
import { useGuild } from "../guild/GuildProvider";
import type { Audience, NotificationPrefs } from "./types";

const track = { false: color.surfaceRaised, true: color.success } as const;

function SwitchRow({ label, icon, value, onChange, testID }: { label: string; icon: "bell" | "flag" | "friends" | "moon" | "shield"; value: boolean; onChange: (v: boolean) => void; testID: string }) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchIcon}>
        <Icon name={icon} size={22} color={color.textSecondary} />
      </View>
      <AppText variant="listTitle" style={styles.grow}>{label}</AppText>
      <Switch testID={testID} value={value} onValueChange={onChange} trackColor={track} thumbColor={value ? color.surfaceSheet : undefined}
        {...({ activeThumbColor: color.surfaceSheet } as object)} accessibilityLabel={label} />
    </View>
  );
}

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
  const [help, setHelp] = useState(false);
  const push = usePush();
  const [asking, setAsking] = useState(false);
  const turnOn = async () => {
    setAsking(true);
    await push.ask();
    setAsking(false);
  };
  return (
    <PushedScreen title="Notifications" testID="notifications-screen" onBack={() => router.back()}>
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
          <View>
            <SwitchRow testID="pref-push" label="Allow notifications" icon="bell" value={prefs.push} onChange={(push) => void save({ ...prefs, push })} />
            <SwitchRow testID="pref-territory" label="Territory changes" icon="flag" value={prefs.territory} onChange={(territory) => void save({ ...prefs, territory })} />
            <SwitchRow testID="pref-friends" label="Friend requests" icon="friends" value={prefs.friends} onChange={(friends) => void save({ ...prefs, friends })} />
            <SwitchRow testID="pref-guild" label="Guild news" icon="shield" value={prefs.guild ?? true} onChange={(guild) => void saveGuild(guild)} />
            <SwitchRow testID="pref-quiet" label="Quiet hours" icon="moon" value={prefs.quiet} onChange={(quiet) => void save({ ...prefs, quiet })} />
          </View>
          {prefs.quiet ? (
            <View>
              <TimeField testID="quiet-from" label="From" minutes={prefs.quietStart} onChange={(quietStart) => void save({ ...prefs, quietStart })} />
              <TimeField testID="quiet-until" label="Until" minutes={prefs.quietEnd} onChange={(quietEnd) => void save({ ...prefs, quietEnd })} />
            </View>
          ) : null}
          <FlatRow icon="help" title="How alerts work" expanded={help} height={64} onPress={() => setHelp(!help)} />
          {help && <AppText variant="rowValue" tone="textSecondary">Your inbox is always complete, even when alerts are off. Quiet hours hold alerts until they end, using local time. Alerts hide names and places. Captures from one adventure arrive together. Season resets don’t send an alert for each place.</AppText>}
          {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
        </>
      ) : null}
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
    </PushedScreen>
  );
}

export function BlockedScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const view = useLoad(() => api.blocked(), "blocked");
  const [error, setError] = useState("");
  const unblock = async (name: string) => {
    setError((await api.unblock(name))?.status === "ok" ? "" : "Can't reach Wayborn. Nothing changed.");
    void view.reload();
  };
  return (
    <PushedScreen title="Blocked players" testID="blocked-screen" onBack={() => router.back()}>
      {view.status === "offline" && !view.data ? <OfflineNotice what="blocked players" retry={() => void view.reload()} /> : null}
      {view.data && view.data.length === 0 ? <Notice title="Nobody is blocked" body="Blocked players can't find you, see your shared activity or send requests. They are never told." /> : null}
      {view.data && view.data.length > 0 ? (
        <ListGroup>
          {view.data.map((blocked) => (
            <PlayerRow key={blocked.name} name={blocked.name} look={blocked.look} trailing={<Button variant="secondary" label="Unblock" onPress={() => void unblock(blocked.name)} />} />
          ))}
        </ListGroup>
      ) : null}
      {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
    </PushedScreen>
  );
}

// Activity sharing (D25 amendment): the default for adventures confirmed from now on. Friends for new players; a player
// who existed before it keeps Private until they choose. It never changes an adventure that already exists: each one
// can still be shared or hidden from its own screen. Pattern: the Specialization list (no dedicated design yet).
const OPTIONS: { audience: Audience; label: string; detail: string; icon: "friends" | "lock" }[] = [
  { audience: "friends", label: "Friends", detail: "Share a summary and a zone shape automatically", icon: "friends" },
  { audience: "private", label: "Private", detail: "Share only the adventures you choose", icon: "lock" },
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
    <PushedScreen title="Activity sharing" testID="sharing-screen" onBack={() => router.back()}>
      {view.status === "loading" && <AppText tone="textSecondary">Checking your sharing choice…</AppText>}
      {view.status === "offline" && !current ? <OfflineNotice what="your sharing choice" retry={() => void view.reload()} /> : null}
      {current ? (
        <>
          <View style={styles.heading}>
            <BlockHead title="New adventures" />
          </View>
          <View style={styles.choices}>
            {OPTIONS.map((option, index) => (
              <View key={option.audience}>
                {index > 0 ? <Rule style={styles.choiceRule} /> : null}
                <FlatRow
                  testID={`sharing-${option.audience}`}
                  icon={option.icon}
                  title={option.label}
                  trailing={option.audience === current ? <Icon name="check" size={22} color={color.success} /> : null}
                  chevron={false}
                  height={70}
                  accessibilityLabel={`${option.label}. ${option.detail}`}
                  disabled={saving}
                  checked={option.audience === current}
                  onPress={() => void choose(option.audience)}
                />
              </View>
            ))}
          </View>
          <AppText variant="paragraph" tone="textSecondary" style={styles.explain}>
            {current === "friends"
              ? "With a display name, friends see time, distance, places and zone shapes. Blocked players can’t see these summaries."
              : "New adventures are visible only to you. You can share one later."}
          </AppText>
          <AppText variant="listTitle" tone="textSuccess" style={styles.private}>Routes and location stay private.</AppText>
          {view.data?.audience === "private" && !view.data.chosen && !edited && (
            <AppText variant="paragraph" tone="textSecondary">You joined before automatic sharing, so yours stays private unless you change it.</AppText>
          )}
          <AppText variant="paragraph" tone="textSecondary" style={styles.past}>Past adventures keep their settings. Change each one in Activity.</AppText>
          {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
        </>
      ) : null}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 74 },
  switchIcon: { width: 22, marginLeft: 2, alignItems: "center" },
  grow: { flex: 1 },
  heading: { marginTop: 33 },
  choices: { marginTop: 16 },
  choiceRule: { marginVertical: 7 },
  explain: { marginTop: 30 },
  private: { marginTop: 45 },
  past: { marginTop: 56 },
});
