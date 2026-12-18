// Standings agreement, area picker and Settings › Standings (design/scoreboard S13, S14, S16, S17/S18/S27).
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { SheetFrame } from "../economy/SheetFrame";
import { AppText as T, Button, FlatRow, Icon, Rule, TextAction, TextField, color } from "../ui";
import { useAreaHint } from "./useAreaHint";
import { scoreboardApi } from "./api";
import { countryName, visibilitySummary } from "./model";
import type { Region, StandingsSettings } from "./types";

function useScoreboard() {
  const account = useAccountId();
  return useMemo(() => scoreboardApi(account), [account]);
}
function useSettings() {
  const api = useScoreboard();
  const [settings, set] = useState<StandingsSettings | null | undefined>();
  const [attempt, retry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      set(undefined);
      void api.settings().then((s) => live && set(s));
      return () => {
        live = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps -- an explicit retry restarts the focused request
    }, [api, attempt]),
  );
  return { api, settings, set, reload: useCallback(() => retry((n) => n + 1), []) };
}

/** The one informed agreement (SCOREBOARD-18): asked once, kept across rounds and seasons, changed only in Settings. */
export function StandingsAgreement() {
  const { api, settings } = useSettings();
  const router = useRouter();
  const [local, setLocal] = useState(true);
  const [national, setNational] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const join = async () => {
    setBusy(true);
    const result = await api.agree(local, national);
    setBusy(false);
    if (result?.status === "ok") router.back();
    else setFailed(true);
  };
  return (
    <SheetFrame testID="standings-agreement">
      <T variant="title">Share your standings?</T>
      <T tone="textSecondary">Others see your name, look, points and place.</T>
      <T tone="textSecondary">Local standings can show which municipalities you play in.</T>
      <T variant="cardTitle" tone="textSuccess">Never your routes, exact places or activity times.</T>
      <Rule />
      <Toggle title="Local standings" detail="All municipalities where you qualify" value={local} onChange={setLocal} />
      <Toggle title="National standings" detail={settings?.country ? countryName(settings.country) : "Your country"} value={national} onChange={setNational} />
      {failed && <T tone="textDanger">Couldn’t confirm. Check your connection and try again.</T>}
      <Button label="Save visibility" icon="check" loading={busy} onPress={join} testID="standings-agree" />
      <View style={styles.center}>
        <TextAction large label="Not now" tone="textPrimary" onPress={() => router.back()} />
      </View>
      <T variant="captionStrong" tone="textSecondary" align="center">Change this anytime in Settings.</T>
    </SheetFrame>
  );
}

function Toggle({ title, detail, value, onChange, disabled }: { title: string; detail: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={styles.toggle}>
      <View style={styles.grow}>
        <T variant="cardTitle">{title}</T>
        <T variant="subtitle" tone="textSecondary">{detail}</T>
      </View>
      <Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: color.success }} />
    </View>
  );
}

/** Settings › Standings (S16). Switching off hides your row at once; points and results are kept (SCOREBOARD-19). */
export function StandingsSettingsScreen() {
  const { api, settings, set, reload } = useSettings();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const change = async (local: boolean, national: boolean) => {
    if (!settings) return;
    if (!settings.agreed) return router.push("/standings-agreement");
    setBusy(true);
    const result = await api.setVisibility(local, national, settings.revision);
    setBusy(false);
    // An older request never overwrites a newer choice (SCOREBOARD-13): show the server's current choices.
    if (result && "agreed" in result) set(result);
    setNote(result?.status === "ok" ? null : result?.status === "stale" ? "Your choices changed on another device. Showing the latest." : "Couldn’t confirm the change. Try again.");
  };
  return (
    <PushedScreen title="Standings" testID="standings-settings" onBack={() => router.back()}>
      {settings === undefined ? (
        <ActivityIndicator color={color.accent} />
      ) : settings === null ? (
        <View style={styles.gap}>
          <T>Standings settings are unavailable. Check your connection.</T>
          <Button variant="secondary" label="Try again" onPress={reload} />
        </View>
      ) : (
        <>
          <T variant="subheading">Show my score in</T>
          <Toggle title="Local standings" detail="All municipalities where you qualify" value={settings.agreed && settings.local} disabled={busy}
            onChange={(v) => change(v, settings.national)} />
          <Toggle title="National standings" detail={countryName(settings.country)} value={settings.agreed && settings.national} disabled={busy}
            onChange={(v) => change(settings.local, v)} />
          {note && <T tone="textDanger">{note}</T>}
          <Rule />
          <T variant="subheading">Default area</T>
          <FlatRow icon="compass" title="Country" value={countryName(settings.country)} onPress={() => router.push({ pathname: "/standings-area", params: { mode: "home" } })} />
          <FlatRow icon="place" title="Municipality" value={settings.municipalityLabel ?? "Not chosen"} onPress={() => router.push({ pathname: "/standings-area", params: { mode: "home", country: settings.country ?? "" } })} />
          <Rule />
          <T tone="textSecondary">Hiding your score removes you from that board immediately. You keep your points.</T>
          <T variant="cardTitle" tone="textSuccess">Routes, exact places and times are never shown.</T>
        </>
      )}
    </PushedScreen>
  );
}

export function useStandingsSummary() {
  const { settings } = useSettings();
  return settings === undefined ? undefined : visibilitySummary(settings);
}

/**
 * Country, then municipality (S14). `home` saves the default boards (Settings, onboarding); `browse` only opens another
 * board in Frontier. Neither ever assigns captures or grants progress, and neither needs a location fix.
 */
export function StandingsArea({ onDone }: { onDone?: () => void } = {}) {
  const params = useLocalSearchParams<{ mode?: string; country?: string }>();
  const mode = params.mode === "browse" ? "browse" : "home";
  const { api, settings } = useSettings();
  const router = useRouter();
  const [country, setCountry] = useState<string | null>(params.country || null);
  const [query, setQuery] = useState("");
  const [regions, setRegions] = useState<Region[] | null | undefined>();
  const [failed, setFailed] = useState(false);
  const hint = useAreaHint(!!settings?.supported.length);
  const chosenCountry = country ?? settings?.country ?? (settings?.supported.length === 1 ? settings.supported[0] : null);

  useEffect(() => {
    if (!chosenCountry) return;
    let live = true;
    const t = setTimeout(() => {
      setRegions(undefined);
      void (async () => {
        const all: Region[] = [];
        let after = "";
        do {
          const page = await api.regions(chosenCountry, query, after);
          if (!live) return;
          if (page?.status !== "ok") return setRegions(null);
          all.push(...(page.regions ?? []));
          after = page.next ?? "";
        } while (after);
        setRegions(all);
      })();
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [api, chosenCountry, query]);

  const finish = () => (onDone ? onDone() : router.back());
  const pick = async (code: string) => {
    if (!chosenCountry) return;
    if (mode === "browse") return router.navigate({ pathname: "/frontier", params: { section: "local", area: code } });
    const result = await api.select(chosenCountry, code);
    if (result?.status === "ok") finish();
    else setFailed(true);
  };
  const home = settings?.homes?.[chosenCountry ?? ""] ?? null;

  const body =
    settings === undefined ? (
      <ActivityIndicator color={color.accent} />
    ) : settings === null ? (
      <T>Areas are unavailable. Check your connection.</T>
    ) : !settings.supported.length ? (
      <T tone="textSecondary">Standings aren’t available in any country yet. You can still explore and capture as usual.</T>
    ) : !chosenCountry ? (
      <View>
        <T variant="subheading">Country</T>
        {settings.supported.map((c) => (
          <FlatRow key={c} icon="compass" title={countryName(c)} onPress={() => setCountry(c)} />
        ))}
      </View>
    ) : (
      <>
        {settings.supported.length > 1 && (
          <FlatRow icon="compass" title="Country" value={countryName(chosenCountry)} onPress={() => setCountry(null)} />
        )}
        <TextField
          label="Search municipalities"
          hideLabel
          placeholder="Search municipalities"
          leadingIcon="search"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          testID="standings-search"
        />
        {failed && <T tone="textDanger">Couldn’t save your choice. Try again.</T>}
        {!query && hint?.country === chosenCountry && hint.code && hint.label && (
          <FlatRow icon="place" title={hint.label} detail="From your location" onPress={() => pick(hint.code!)} />
        )}
        {regions === undefined ? (
          <ActivityIndicator color={color.accent} />
        ) : regions === null ? (
          <T>Municipalities are unavailable. Check your connection.</T>
        ) : (
          <View>
            {regions.map((r) => (
              <Pressable
                key={r.code}
                accessibilityRole="radio"
                accessibilityState={{ checked: r.code === home }}
                onPress={() => pick(r.code)}
                style={({ pressed }) => [styles.region, pressed && styles.pressed]}
              >
                <T variant="cardTitle" style={styles.grow}>
                  {r.label}
                </T>
                {r.code === home && <Icon name="check" size={20} color={color.success} />}
              </Pressable>
            ))}
          </View>
        )}
        <T variant="captionStrong" tone="textSecondary" align="center">
          Browsing doesn’t change where your points count.
        </T>
      </>
    );
  if (onDone) return <ScrollView contentContainerStyle={styles.gap}>{body}</ScrollView>;
  return (
    <PushedScreen title={mode === "browse" ? "Browse" : "Municipality"} testID="standings-area" onBack={() => router.back()}>
      {body}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  gap: { gap: 12 },
  toggle: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64 },
  region: { flexDirection: "row", alignItems: "center", minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.strokeGlass },
  pressed: { opacity: 0.65 },
  center: { alignItems: "center" },
});
