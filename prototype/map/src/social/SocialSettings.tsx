// Notifications (SET-05) and Blocked players (non-canonical: SET-12 is a draft; see docs/m6-social.md).
// Only the categories that exist in M6 are listed: territory changes and friend requests. Competitions,
// Goals and Guild activity have no source yet and are not shown. The inbox always keeps every event; these
// switches only control alerts. Alerts also need a native build (D25, point 10), and the screen says so.
import React, { useEffect, useState } from "react";
import { Switch, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, ListGroup, ListRow, color } from "../ui";
import { deviceUtcOffset, minutesToClock } from "./model";
import { Notice, OfflineNotice, PlayerRow } from "./parts";
import { useLoad, useSocial } from "./SocialProvider";
import type { NotificationPrefs } from "./types";

const track = { false: color.surfaceRaised, true: color.success } as const;
const STEP = 30;

function SwitchRow({ label, icon, value, onChange, testID }: { label: string; icon: "bell" | "flag" | "friends" | "moon"; value: boolean; onChange: (v: boolean) => void; testID: string }) {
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
  const view = useLoad(() => api.prefs(), [api]);
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (view.data) setPrefs(view.data);
  }, [view.data]);
  const save = async (next: NotificationPrefs) => {
    const before = prefs;
    setPrefs(next);
    const result = await api.setPrefs({ ...next, utcOffset: deviceUtcOffset() });
    if (result?.status !== "ok") {
      setPrefs(before);
      setError("Can't reach Wayborn. Your choice was not saved.");
    } else setError("");
  };
  const shift = (key: "quietStart" | "quietEnd") => prefs && void save({ ...prefs, [key]: (prefs[key] + STEP) % 1440 });
  return (
    <PushedScreen title="Notifications" testID="notifications-screen" onBack={() => router.back()}>
      {view.status === "offline" && !prefs ? <OfflineNotice what="your notification choices" retry={() => void view.reload()} /> : null}
      {prefs ? (
        <>
          <Notice title="Your inbox is always complete" body="Alerts on this device need an app build that supports push. Until then everything arrives in your inbox, and these choices are saved for when alerts start." />
          <ListGroup>
            <SwitchRow testID="pref-push" label="Allow notifications" icon="bell" value={prefs.push} onChange={(push) => void save({ ...prefs, push })} />
          </ListGroup>
          <AppText variant="overline" tone="textSecondary">ALERT ME ABOUT</AppText>
          <ListGroup>
            <SwitchRow testID="pref-territory" label="Territory changes" icon="flag" value={prefs.territory} onChange={(territory) => void save({ ...prefs, territory })} />
            <SwitchRow testID="pref-friends" label="Friend requests" icon="friends" value={prefs.friends} onChange={(friends) => void save({ ...prefs, friends })} />
          </ListGroup>
          <AppText variant="caption" tone="textSecondary">Several captures in one adventure arrive as one alert. Season resets never send one alert per place.</AppText>
          <AppText variant="overline" tone="textSecondary">QUIET HOURS</AppText>
          <ListGroup>
            <SwitchRow testID="pref-quiet" label="Quiet hours" icon="moon" value={prefs.quiet} onChange={(quiet) => void save({ ...prefs, quiet })} />
            <ListRow label="From" value={minutesToClock(prefs.quietStart)} onPress={() => shift("quietStart")} accessibilityHint="Moves the start by 30 minutes" />
            <ListRow label="Until" value={minutesToClock(prefs.quietEnd)} onPress={() => shift("quietEnd")} accessibilityHint="Moves the end by 30 minutes" />
          </ListGroup>
          <AppText variant="caption" tone="textSecondary">During quiet hours alerts wait; your inbox still shows everything. Times follow this phone's clock.</AppText>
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
  const view = useLoad(() => api.blocked(), [api]);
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
