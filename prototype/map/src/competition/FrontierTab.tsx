// The Frontier tab (design/places frontier and navigation): the mountain. Scoreboard and Leagues share one screen, so the
// title, the tabs and the switch stay where they are while the scene and the words under it change.
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useNavigation, usePathname, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { useEconomy } from "../economy/EconomyProvider";
import { useGuild } from "../guild/GuildProvider";
import { CALM_PATHS } from "../navigation/tabs";
import { PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { LeagueBody, leagueArt, leagueRead } from "../scoreboard/LeaguePanel";
import { StandingsBody, standingsArt, useStandings } from "../scoreboard/StandingsPanel";
import { SectionTabs } from "../scoreboard/StandingsPieces";
import { scoreboardApi } from "../scoreboard/api";
import { HEADER, podiumArt, summitGround, trailArt } from "../scoreboard/summit";
import { HeaderIconButton, LargeTitleHeader, Segmented } from "../ui";
import { GuildRace, NextSeason, useSeasonState } from "./Frontier";
import { useRead } from "./useRead";

type Section = "local" | "national" | "league" | "guilds";
type Group = "standings" | "leagues";
const GROUPS: readonly { value: Group; label: string }[] = [
  { value: "standings", label: "Scoreboard" },
  { value: "leagues", label: "Leagues" },
];
const SCOPES: Record<Group, readonly { value: Section; label: string }[]> = {
  standings: [
    { value: "local", label: "Local" },
    { value: "national", label: "National" },
  ],
  leagues: [
    { value: "league", label: "Individual" },
    { value: "guilds", label: "Guild" },
  ],
};
const groupOf = (section: Section): Group => (section === "local" || section === "national" ? "standings" : "leagues");

/**
 * Whether geographic standings exist for this player. Without a supported country Frontier is the guild race alone
 * (SCOREBOARD rule 2); while the server can't be reached the boards stay and say so.
 */
function useStandingsAvailable() {
  const account = useAccountId();
  const [value, set] = useState<boolean | undefined>();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void scoreboardApi(account).settings().then((s) => live && set(!s || s.supported.length > 0));
      return () => {
        live = false;
      };
    }, [account]),
  );
  return value;
}

export function FrontierScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const path = usePathname();
  const account = useAccountId();
  const { look } = useEconomy();
  const { state: guild } = useGuild();
  const asked = useLocalSearchParams<{ section?: Section; area?: string }>();
  const [picked, pick] = useState(asked.section);
  const [area, setArea] = useState(asked.area);
  // Another screen can ask for a board once (the guild's league, a browsed municipality); the request is cleared when honoured.
  const request = asked.section ? `${asked.section} ${asked.area ?? ""}` : null;
  const [honoured, setHonoured] = useState(request);
  if (request !== honoured) {
    setHonoured(request);
    if (asked.section) {
      pick(asked.section);
      setArea(asked.area);
    }
  }
  useEffect(() => {
    if (request) navigation.setParams({ section: undefined, area: undefined } as never);
  }, [request, navigation]);
  // A browsed municipality lasts until the player opens another tab; the tab then starts at home again.
  if (area && !asked.section && path !== "/frontier" && CALM_PATHS.includes(path)) setArea(undefined);

  const available = useStandingsAvailable();
  const season = useSeasonState();
  const playerLeague = useRead(useCallback(() => leagueRead(account, false), [account]));
  const guildLeague = useRead(useCallback(() => leagueRead(account, true), [account]));
  // A backend without the player league shows the guild race alone.
  const sections = [...SCOPES.standings, ...SCOPES.leagues].filter((s) => s.value !== "league" || playerLeague.value?.status !== "disabled");
  // The last board of each group, so switching back keeps it.
  const [kept, keep] = useState<Partial<Record<Group, Section>>>({});
  const section: Section = available === false ? "guilds" : picked && sections.some((s) => s.value === picked) ? picked : "local";
  const group = groupOf(section);
  const scopes = sections.filter((s) => groupOf(s.value) === group);
  const header = available === false ? HEADER.pushed : scopes.length > 1 ? HEADER.switched : HEADER.tabs;
  const scope = section === "national" ? "national" : "local";
  const board = useStandings(scope, scope === "local" ? area : undefined, available === true && group === "standings");
  const inGuild = section === "guilds";
  const league = inGuild ? guildLeague : playerLeague;
  const race = available === false || (group === "leagues" && league.value?.status === "disabled");

  const refresh = () => {
    season.reload();
    playerLeague.reload();
    guildLeague.reload();
    board.reload();
  };
  const art = available === undefined ? podiumArt("sunset", header)
    : race ? trailArt("meadow", header)
      : group === "standings" ? standingsArt(board, header, look)
        : leagueArt(league.value, inGuild, header, look, guild?.guild?.emblem ?? null);
  return (
    <PlaceScreen testID="frontier-overview" place="summit" headerPlace="summitHeader" ground={summitGround} art={art}
      contentKey={race ? "race" : group === "standings" ? `${section} ${area ?? ""} ${board.kind}` : `${section} ${league.value?.status ?? ""}`}
      header={
        <View style={styles.header}>
          <LargeTitleHeader title="Frontier" accessory={
            <View style={styles.actions}>
              {available === false ? null : <HeaderIconButton icon="retry" accessibilityLabel="Refresh Frontier" onPress={refresh} />}
              <HeaderIconButton icon="info" accessibilityLabel={race ? "Rules and rewards" : "Rules"}
                onPress={() => router.push({ pathname: "/frontier/[page]", params: race ? { page: "rules" } : { page: "rules", section } })} />
            </View>
          } />
          {available === false ? null : (
            <>
              <View style={styles.tabs}>
                <SectionTabs options={GROUPS} value={group} onChange={(next) => {
                  keep((k) => ({ ...k, [group]: section }));
                  pick(kept[next] ?? sections.find((s) => groupOf(s.value) === next)!.value);
                }} />
              </View>
              {scopes.length > 1 ? (
                <View style={styles.scopes}>
                  <Segmented label={group === "standings" ? "Scoreboard area" : "League race"} options={scopes} value={section} onChange={pick} />
                </View>
              ) : null}
            </>
          )}
        </View>
      }>
      {(bottom) => (
        <UnderScene from={race ? 450 : header} headerEnd={header} bottom={bottom}>
          {available === undefined ? null
            : race ? <GuildRace season={season} />
              : group === "standings" ? <StandingsBody board={board} header={header} onScope={pick} />
                : <LeagueBody data={league.value} guild={inGuild} header={header} reload={league.reload} />}
          {inGuild && !race && season.data?.nextSeason ? <NextSeason season={season.data.nextSeason} /> : null}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  // The title row 52 to 100, the tabs 98 to 142 and the switch 146 to 190, under a 52 pt status bar.
  header: { paddingTop: 4 },
  actions: { flexDirection: "row", marginRight: -11 },
  tabs: { marginTop: -2 },
  scopes: { marginTop: 4, marginHorizontal: 20 },
});
