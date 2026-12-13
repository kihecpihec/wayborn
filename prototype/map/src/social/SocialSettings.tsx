// Notifications (SET-05) and Blocked players (non-canonical: SET-12 is a draft; see docs/m6-social.md).
// Only the categories that exist in M6 are listed: territory changes and friend requests. Competitions,
// Goals have no source yet and are not shown. The inbox always keeps every event; these
// switches only control alerts. Alerts also need a native build (D25, point 10), and the screen says so.
import React, { useState } from "react";
import { Switch, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, ListFootnote, ListGroup, ListRow, color, haptics } from "../ui";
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
    <View>
      <ListRow label={label} icon={icon} iconFill={color.tileBlue} chevron={false} accessibilityLabel={`${label}, ${value ? "on" : "off"}`} />
      <View style={{ position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" }}>
        <Switch testID={testID} value={value} onValueChange={onChange} trackColor={track} accessibilityLabel={label} />
      </View>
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
            <Notice title="Alerts need the iPhone app" body="Your inbox is always complete. Alerts arrive on iPhone; these choices are saved for it." />
          ) : push.permission === "undetermined" ? (
            <Notice title="Get alerts on this iPhone" body="Wayborn tells you when ground changes hands, a friend asks to connect or your guild has news. Messages never show names or places. Your inbox is always complete." action={{ label: asking ? "Asking…" : "Turn on alerts", onPress: () => void turnOn(), icon: "bell" }} />
          ) : push.permission === "denied" ? (
            <Notice title="Alerts are off in iPhone Settings" body="Your inbox is still complete. To get alerts, allow notifications for Wayborn in Settings." action={{ label: "Open Settings", onPress: openSystemSettings, icon: "settings" }} />
          ) : (
            <Notice title="Alerts are on for this iPhone" body="Your inbox is always complete, even when alerts are off or paused by quiet hours." />
          )}
          <ListGroup>
            <SwitchRow testID="pref-push" label="Allow notifications" icon="bell" value={prefs.push} onChange={(push) => void save({ ...prefs, push })} />
          </ListGroup>
          <AppText variant="overline" tone="textSecondary">ALERT ME ABOUT</AppText>
          <ListGroup>
            <SwitchRow testID="pref-territory" label="Territory changes" icon="flag" value={prefs.territory} onChange={(territory) => void save({ ...prefs, territory })} />
            <SwitchRow testID="pref-friends" label="Friend requests" icon="friends" value={prefs.friends} onChange={(friends) => void save({ ...prefs, friends })} />
            <SwitchRow testID="pref-guild" label="Guild news" icon="shield" value={prefs.guild ?? true} onChange={(guild) => void saveGuild(guild)} />
          </ListGroup>
          <AppText variant="caption" tone="textSecondary">Several captures in one adventure arrive as one alert. Season resets never send one alert per place.</AppText>
          <AppText variant="overline" tone="textSecondary">QUIET HOURS</AppText>
          <ListGroup>
            <SwitchRow testID="pref-quiet" label="Quiet hours" icon="moon" value={prefs.quiet} onChange={(quiet) => void save({ ...prefs, quiet })} />
            <TimeField testID="quiet-from" label="From" minutes={prefs.quietStart} onChange={(quietStart) => void save({ ...prefs, quietStart })} />
            <TimeField testID="quiet-until" label="Until" minutes={prefs.quietEnd} onChange={(quietEnd) => void save({ ...prefs, quietEnd })} />
          </ListGroup>
          <AppText variant="caption" tone="textSecondary">During quiet hours alerts wait; your inbox still shows everything. Times follow this phone&apos;s clock.</AppText>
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
    setError((await api.unblock(name)) ? "" : "Can't reach Wayborn. Nothing changed.");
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
  const current = edited ?? view.data?.audience ?? null;
  const choose = async (next: Audience) => {
    if (next === current) return;
    haptics.selection();
    const before = edited;
    setEdited(next);
    const result = await api.setSharingPrefs(next);
    if (result?.status !== "ok") {
      setEdited(before);
      setError("Can't reach Wayborn. Your choice was not saved.");
    } else setError("");
  };
  return (
    <PushedScreen title="Activity sharing" testID="sharing-screen" onBack={() => router.back()}>
      {view.status === "offline" && !current ? <OfflineNotice what="your sharing choice" retry={() => void view.reload()} /> : null}
      {current ? (
        <>
          <AppText variant="overline" tone="textSecondary">NEW ADVENTURES</AppText>
          <ListGroup>
            {OPTIONS.map((option) => (
              <ListRow
                key={option.audience}
                testID={`sharing-${option.audience}`}
                icon={option.icon}
                iconFill={color.tileBlue}
                label={option.label}
                value={option.audience === current ? "Selected" : undefined}
                valueTone={option.audience === current ? "textSuccess" : "textSecondary"}
                accessibilityLabel={`${option.label}. ${option.detail}${option.audience === current ? ", selected" : ""}`}
                onPress={() => void choose(option.audience)}
                chevron={false}
              />
            ))}
          </ListGroup>
          <ListFootnote
            text={
              current === "friends"
                ? "Each adventure you finish is shared with your friends once it is confirmed: the time, distance, places found and a zone shape. Never the route or where it is. Blocked players never see it."
                : "Nothing is shared unless you choose to. You can share any adventure from its own screen."
            }
          />
          {view.data && !view.data.chosen && !edited ? (
            <Notice title={view.data.audience === "private" ? "Kept private until you choose" : "Friends is the default"} body={view.data.audience === "private" ? "You joined before automatic sharing, so nothing changed for you. Pick Friends to share new adventures automatically." : "New adventures are shared with friends unless you change this. Adventures you finished earlier stay private."} />
          ) : null}
          <AppText variant="caption" tone="textSecondary">
            Changing this never changes adventures you already finished. Open any adventure to share it, or to stop sharing it, whenever you like.
          </AppText>
          {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
        </>
      ) : null}
      {view.status === "loading" ? <AppText tone="textSecondary">Loading…</AppText> : null}
    </PushedScreen>
  );
}
