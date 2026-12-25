// Standings agreement, area picker and Settings › Scoreboard (design/journeys S13, S14, S16, S17/S18/S27).
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { useAccountId } from "../AccountContext";
import { PushedScreen } from "../navigation/TabScreen";
import { SheetFrame } from "../economy/SheetFrame";
import { AppText as T, Button, FlatRow, Icon, LeagueBadge, Segmented, SwitchRow, TextAction, TextField, Tap, color, journeys, usePlaceTheme } from "../ui";
import { leagueRead } from "./LeaguePanel";
import { SummitRow } from "./StandingsPieces";
import { confirmedTier } from "./leagueTier";
import { useAreaHint } from "./useAreaHint";
import { scoreboardApi, type LeagueAudience } from "./api";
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
  // design/journeys S13, from the sheet's top at 210: the title at 253, the disclosure at 308, the privacy line at 389,
  // the rule at 460, the switches at 482 and 554, the note at 616, Save visibility at 691 and Not now at 756.
  return (
    <SheetFrame testID="standings-agreement" surface={journeys.actionSheet}>
      <View style={styles.sheet}>
        <T variant="agreementTitle" accessibilityRole="header" style={styles.sheetTitle}>Share your place?</T>
        <View style={styles.disclosure}>
          <T variant="explanation">Others see your name, look, points and place. The Local scoreboard can reveal which municipalities you play in.</T>
        </View>
        <View style={styles.private}>
          <T variant="explanation" tone="textSuccess">Your routes, exact locations and activity times stay private.</T>
        </View>
        <Rule style={styles.sheetRule} />
        <View style={styles.switchFirst}>
          <SwitchRow title="Local scoreboard" detail="Shows where you play when you qualify" value={local} onChange={setLocal} />
        </View>
        <View style={styles.switchNext}>
          <SwitchRow title="National scoreboard" detail={settings?.country ? countryName(settings.country) : "Your country"} value={national} onChange={setNational} />
        </View>
        <View style={styles.sheetNote}>
          {failed ? (
            <T variant="introNote" tone="textDanger" align="center">Couldn’t confirm. Check your connection and try again.</T>
          ) : (
            <T variant="introNote" tone="textSecondary" align="center">These choices apply to future rounds. Change them anytime in Settings.</T>
          )}
        </View>
        <Button variant="mint" label="Save visibility" loading={busy} onPress={join} testID="standings-agree" style={styles.save} />
        <View style={styles.notNow}>
          <TextAction large label="Not now" tone="textPrimary" onPress={() => router.back()} />
        </View>
      </View>
    </SheetFrame>
  );
}

/** Settings › Scoreboard (S16). Switching off hides your row at once; points and results are kept (SCOREBOARD-19). */
export function StandingsSettingsScreen() {
  const { api, settings, set, reload } = useSettings();
  const router = useRouter();
  const account = useAccountId();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [league, setLeague] = useState<ReturnType<typeof confirmedTier>>(null);
  const [audience, setAudience] = useState<LeagueAudience | null>(null);
  const [audienceNote, setAudienceNote] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void leagueRead(account, false).then((read) => live && setLeague(confirmedTier(read)));
      void api.profileAudience().then((read) => live && setAudience(read?.audience ?? null));
      return () => {
        live = false;
      };
    }, [account, api]),
  );
  // LEAGUES-12: the choice is saved on the server; a failed save returns to the confirmed choice.
  const chooseAudience = async (next: LeagueAudience) => {
    const before = audience;
    setAudience(next);
    const result = await api.setProfileAudience(next);
    const ok = result?.status === "ok";
    setAudienceNote(!ok);
    if (!ok) setAudience(before);
  };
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
    <PushedScreen place="camp" title="Scoreboard" testID="standings-settings" onBack={() => router.back()}>
      {settings === undefined ? (
        <ActivityIndicator color={color.accent} />
      ) : settings === null ? (
        <View style={styles.gap}>
          <T>Scoreboard settings are unavailable. Check your connection.</T>
          <Button variant="secondary" label="Try again" onPress={reload} />
        </View>
      ) : (
        // design/journeys S16: the heading at 114, the switches at 151 and 222, the note at 286, the rule at 358, your
        // league from 378, the default area from 610.
        <View>
          <T variant="blockHeading" accessibilityRole="header" style={styles.firstHead}>Show my score in</T>
          <View style={styles.switchFirstPage}>
            <SwitchRow title="Local scoreboard" detail="Shows where you play when you qualify" value={settings.agreed && settings.local} disabled={busy}
              onChange={(v) => change(v, settings.national)} />
          </View>
          <View style={styles.switchNextPage}>
            <SwitchRow title="National scoreboard" detail={countryName(settings.country)} value={settings.agreed && settings.national} disabled={busy}
              onChange={(v) => change(settings.local, v)} />
          </View>
          <View style={styles.pageNote}>
            <T variant="introNote" tone={note ? "textDanger" : "textSecondary"}>{note ?? "Turning a board off hides your row immediately. You keep your points and results."}</T>
          </View>
          {audience ? (
            <>
              <Rule style={styles.pageRule} />
              <T variant="blockHeading" accessibilityRole="header" style={styles.sectionHead}>On my profile</T>
              <View style={styles.league} accessible accessibilityLabel={league ? `Current player league, ${league.name}` : "Current player league, none this round"}>
                {league ? <LeagueBadge ladder="player" tier={league.rank} size={52} label={false} /> : <View style={styles.noBadge} />}
                <View style={styles.leagueText}>
                  <T variant="profileLeagueTitle">Current player league</T>
                  <T variant="link" tone={league ? undefined : "textSecondary"} style={league ? { color: league.tone } : null}>{league ? league.name : "None this round"}</T>
                </View>
              </View>
              {/* design/journeys S16, L01, L02: who sees it; the group and score never do. */}
              <View style={styles.audience} testID="league-audience">
                <Segmented<LeagueAudience>
                  role="radio"
                  label="Who can see your league"
                  value={audience}
                  onChange={(next) => void chooseAudience(next)}
                  options={[
                    { value: "private", label: "Only me" },
                    { value: "friends", label: "Friends" },
                    { value: "everyone", label: "Everyone" },
                  ]}
                />
              </View>
              <View style={styles.leagueNote}>
                <T variant="introNote" tone={audienceNote ? "textDanger" : "textSecondary"}>
                  {audienceNote ? "Couldn’t save who can see your league. Try again." : AUDIENCE_NOTE[audience]}
                </T>
              </View>
            </>
          ) : null}
          <Rule style={audience ? styles.areaRule : styles.pageRule} />
          <T variant="blockHeading" accessibilityRole="header" style={styles.areaHead}>Default area</T>
          <View style={styles.areaRows}>
            <FlatRow ruled height={47} icon="globe" title="Country" value={countryName(settings.country)} onPress={() => router.push({ pathname: "/standings-area", params: { mode: "home" } })} />
            <FlatRow ruled height={47} icon="location" title="Municipality" value={settings.municipalityLabel ?? "Not chosen"} onPress={() => router.push({ pathname: "/standings-area", params: { mode: "home", country: settings.country ?? "" } })} />
          </View>
        </View>
      )}
    </PushedScreen>
  );
}

/**
 * The country and municipality the player competes in by default, on Settings › Location. The same choice as "Default area"
 * on Settings › Scoreboard. Only the municipality can be changed here. The rows keep their place while the choice loads.
 */
export function DefaultAreaRows() {
  const { settings, reload } = useSettings();
  const router = useRouter();
  const country = settings ? settings.country ?? (settings.supported.length === 1 ? settings.supported[0] : null) : null;
  const open = !!country && !!settings?.supported.includes(country);
  const value = (known: string) => (settings === undefined ? "…" : settings === null ? "Unavailable" : known);
  return (
    <View>
      <FlatRow ruled height={47} testID="default-country" icon="globe" title="Country" value={value(country ? countryName(country) : "Not chosen")} />
      <FlatRow ruled height={47} testID="default-municipality" icon="location" title="Municipality" value={value(settings?.municipalityLabel ?? "Not chosen")}
        accessibilityHint={open ? "Changes where you compete by default" : undefined}
        onPress={open ? () => router.push({ pathname: "/standings-area", params: { mode: "home", country } }) : undefined} />
      <View style={styles.pageNote}>
        <T variant="introNote" tone="textSecondary">
          {settings === null ? "Couldn’t load where you compete. Check your connection."
            : settings && !open ? "The scoreboard isn’t available in your country yet."
              : "Your Local scoreboard opens here. Points count where you capture."}
        </T>
      </View>
      {settings === null ? <Button variant="secondary" label="Try again" onPress={reload} /> : null}
    </View>
  );
}

const AUDIENCE_NOTE: Record<LeagueAudience, string> = {
  private: "Only you can see your league on your profile. This setting doesn’t change your place on the scoreboard.",
  friends: "Only friends can see your league on your profile. Your group and score stay off your profile.",
  everyone: "Anyone who can open your profile can see your league. Your group and score stay off your profile.",
};

export function useStandingsSummary() {
  const { settings } = useSettings();
  return settings === undefined ? undefined : visibilitySummary(settings);
}

/** A hairline in the colour of the place the screen stands in; navy in onboarding's sheets. */
function Rule({ style }: { style: StyleProp<ViewStyle> }) {
  const line = usePlaceTheme()?.separator ?? journeys.rule;
  return <View style={[styles.rule, { backgroundColor: line }, style]} />;
}
function RegionRow(props: ComponentProps<typeof Tap>) {
  const line = usePlaceTheme()?.separator ?? journeys.rule;
  return <Tap {...props} style={[styles.region, { borderColor: line }]} />;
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
  const openTab = useOpenTab();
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
    if (mode === "browse") return openTab({ pathname: "/frontier", params: { section: "local", area: code } });
    const result = await api.select(chosenCountry, code);
    if (result?.status === "ok") finish();
    else setFailed(true);
  };
  const theme = usePlaceTheme();
  const home = settings?.homes?.[chosenCountry ?? ""] ?? null;

  const body =
    settings === undefined ? (
      <ActivityIndicator color={color.accent} />
    ) : settings === null ? (
      <T>Areas are unavailable. Check your connection.</T>
    ) : !settings.supported.length ? (
      <T tone="textSecondary">The scoreboard isn’t available in any country yet. You can still explore and capture as usual.</T>
    ) : !chosenCountry ? (
      <View>
        <T variant="subheading">Country</T>
        {settings.supported.map((c) => (
          <FlatRow key={c} icon="compass" title={countryName(c)} onPress={() => setCountry(c)} />
        ))}
      </View>
    ) : (
      // design/places frontier 36: Country at 106, the search at 164, your location at 232 and every municipality from 364.
      <View style={styles.areaTop}>
        <SummitRow icon="globe" title="Country" value={countryName(chosenCountry)} onPress={settings.supported.length > 1 ? () => setCountry(null) : undefined} />
        <View style={styles.search}>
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
        </View>
        {failed && <T tone="textDanger" style={styles.failed}>Couldn’t save your choice. Try again.</T>}
        {!query && hint?.country === chosenCountry && hint.code && hint.label ? (
          <>
            <T variant="prizeTitle" accessibilityRole="header" style={styles.group}>From your location</T>
            <Tap
              accessibilityRole="radio"
              accessibilityState={{ checked: hint.code === home }} aria-checked={hint.code === home }
              accessibilityLabel={`${hint.label}, from your location`}
              onPress={() => pick(hint.code!)}
              style={styles.near}
            >
              <Icon name="location" size={22} color={theme?.icon ?? color.success} />
              <T variant="rewardTitle" style={styles.nearName} numberOfLines={1}>{hint.label}</T>
              {hint.code === home ? <Icon name="check" size={22} color={color.success} /> : null}
            </Tap>
          </>
        ) : null}
        <T variant="prizeTitle" accessibilityRole="header" style={styles.group}>All municipalities</T>
        {regions === undefined ? (
          <ActivityIndicator color={color.accent} style={styles.loadingRegions} />
        ) : regions === null ? (
          <T style={styles.loadingRegions}>Municipalities are unavailable. Check your connection.</T>
        ) : (
          <View style={styles.regions}>
            {regions.map((r) => (
              <RegionRow
                key={r.code}
                accessibilityRole="radio"
                accessibilityState={{ checked: r.code === home }} aria-checked={r.code === home }
                onPress={() => pick(r.code)}
              >
                <T variant="fieldValue" style={styles.grow}>
                  {r.label}
                </T>
                {r.code === home && <Icon name="check" size={20} color={color.success} />}
              </RegionRow>
            ))}
          </View>
        )}
        <View style={styles.footer}>
          <T variant="stripLine" tone="textSecondary" align="center">{mode === "home" ? "Your Local scoreboard opens here. Points count where you capture." : "Browsing doesn’t change where you score."}</T>
        </View>
      </View>
    );
  if (onDone) return <ScrollView contentContainerStyle={styles.gap}>{body}</ScrollView>;
  return (
    <PushedScreen place="summit" title="Municipality" testID="standings-area" onBack={() => router.back()}>
      {body}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  gap: { gap: 12 },
  region: { flexDirection: "row", alignItems: "center", minHeight: 48, borderBottomWidth: 1 },
  areaTop: { marginTop: -9 },
  search: { marginTop: 8 },
  failed: { marginTop: 8 },
  group: { marginTop: 20 },
  near: { marginTop: 4, minHeight: 48, flexDirection: "row", alignItems: "center" },
  nearName: { flex: 1, marginLeft: 16 },
  regions: { marginTop: 5 },
  loadingRegions: { marginTop: 16 },
  footer: { marginTop: 19, minHeight: 37, justifyContent: "center" },
  rule: { height: 1 },
  // S13 (SheetFrame content starts 36 pt under the sheet's top).
  sheet: { marginTop: -1, marginBottom: 0 },
  sheetTitle: { marginTop: 8, height: 42, marginLeft: 2 },
  disclosure: { marginTop: 13, minHeight: 78, marginHorizontal: 2, justifyContent: "center" },
  private: { marginTop: 3, minHeight: 55, marginHorizontal: 2, justifyContent: "center" },
  sheetRule: { marginTop: 16 },
  switchFirst: { marginTop: 21, height: 52 },
  switchNext: { marginTop: 20, height: 52 },
  sheetNote: { marginTop: 10, minHeight: 54, marginHorizontal: 2, justifyContent: "center" },
  save: { marginTop: 21, minHeight: 55 },
  notNow: { marginTop: 10, height: 52, alignItems: "center", justifyContent: "center" },
  // S16.
  firstHead: { marginTop: 1, height: 24, lineHeight: 24, marginLeft: 2 },
  switchFirstPage: { marginTop: 13, height: 52 },
  switchNextPage: { marginTop: 19, height: 52 },
  pageNote: { marginTop: 12, minHeight: 56, marginHorizontal: 2, justifyContent: "center" },
  pageRule: { marginTop: 16 },
  sectionHead: { marginTop: 16, height: 24, lineHeight: 24, marginLeft: 2 },
  league: { marginTop: 5, height: 54, marginLeft: -5, flexDirection: "row", alignItems: "center" },
  leagueText: { marginLeft: 11 },
  noBadge: { width: 52, height: 52 },
  // S16: the choice at 470 (354 wide from x 18), the note at 520 (63 pt box), the rule at 594.
  audience: { marginTop: 13, marginHorizontal: -2 },
  leagueNote: { marginTop: 6, minHeight: 63, marginHorizontal: 2, justifyContent: "center" },
  areaRule: { marginTop: 11 },
  areaHead: { marginTop: 12, height: 24, lineHeight: 24, marginLeft: 2 },
  areaRows: { marginTop: 3 },
});
