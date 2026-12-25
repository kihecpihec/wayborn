// The Frontier tab (design/places frontier/giant): one giant for each of the four places. The title says where you are and the
// four stones above the tab bar take you to another place.
import { useCallback, useEffect, useMemo, useState } from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useNavigation, usePathname, useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { useEconomy } from "../economy/EconomyProvider";
import { useGuild } from "../guild/GuildProvider";
import { Emblem } from "../guild/parts";
import { CALM_PATHS } from "../navigation/tabs";
import { PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { LeagueBody, LeagueHeader, giantOfLeague, leagueArt, leagueRead, useLeague } from "../scoreboard/LeaguePanel";
import { StandingsBody, StandingsHeader, giantOf, standingsArt, useStandings } from "../scoreboard/StandingsPanel";
import { restArt } from "../scoreboard/GiantScene";
import { GiantHeader, InfoButton, StonePicture, Stones, type Stone } from "../scoreboard/GiantPieces";
import { SeasonSheet, useSeasonSheet } from "../scoreboard/SeasonSheet";
import { scoreboardApi } from "../scoreboard/api";
import { GIANT_HEADER, UNDER } from "../scoreboard/giant";
import { pieces } from "../scoreboard/giantArt";
import { countryName } from "../scoreboard/model";
import { roundCoins, type Board } from "../scoreboard/season";
import type { StandingsSettings } from "../scoreboard/types";
import { audio } from "../audio/audio";
import { Icon, LeagueBadge, color, haptics, places } from "../ui";
import { GuildRace, NextSeason, useSeasonState } from "./Frontier";
import { useRead } from "./useRead";

/** A sideways drag this long, in points, goes to the next place. */
const SWIPE = 56;

/**
 * Your country and municipality. Without a supported country Frontier is the guild race alone (SCOREBOARD rule 2); while
 * the server can't be reached the boards stay and say so.
 */
function useSettings() {
  const account = useAccountId();
  const [value, set] = useState<StandingsSettings | null | undefined>();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void scoreboardApi(account).settings().then((s) => live && set((before) => s ?? before ?? null));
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
  const asked = useLocalSearchParams<{ section?: Board; area?: string }>();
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

  const settings = useSettings();
  const available = settings === undefined ? undefined : !settings || settings.supported.length > 0;
  const season = useSeasonState();
  const playerRead = useRead(useCallback(() => leagueRead(account, false), [account]));
  const guildRead = useRead(useCallback(() => leagueRead(account, true), [account]));
  // A backend without the player league has no stone for it.
  const sections = useMemo(() => (["local", "national", "league", "guilds"] as const).filter((s) => s !== "league" || playerRead.value?.status !== "disabled"), [playerRead.value?.status]);
  const section: Board = available === false ? "guilds" : picked && sections.includes(picked) ? picked : "local";
  const standings = section === "local" || section === "national";
  const board = useStandings(section === "national" ? "national" : "local", section === "local" ? area : undefined, available === true && standings);
  const player = useLeague(account, false, playerRead, section === "league");
  const guilds = useLeague(account, true, guildRead, section === "guilds" && available === true);
  const league = section === "guilds" ? guilds : player;
  const race = available === false || (!standings && league.data?.status === "disabled");
  // The giant may have something to say once the board is here, so the music waits for it (AUDIO).
  const loads = available === undefined || (!race && (standings ? board.kind === "loading" : league.data === undefined || league.moment === undefined));
  useEffect(() => audio.boardLoads(loads), [loads]);
  const sheet = useSeasonSheet();
  const seasonPlaces = useRead(useCallback(() => scoreboardApi(account).seasonPlaces(section === "local" ? area : undefined), [account, area, section]));

  const reload = () => {
    season.reload();
    if (standings) board.reload();
    else league.reload();
  };
  const change = useCallback((next: Board) => {
    // The lit stone reads its board again, and brings you home from a municipality you looked at.
    if (next === "local") setArea(undefined);
    pick(next);
  }, []);
  const swipe = useMemo(
    () => PanResponder.create({
      // Only a clearly sideways drag; everything else scrolls the page.
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 14 && Math.abs(dx) > 2 * Math.abs(dy),
      onPanResponderRelease: (_, { dx }) => {
        const next = sections[sections.indexOf(section) + (dx < 0 ? 1 : -1)];
        if (Math.abs(dx) < SWIPE || !next) return;
        haptics.selection();
        change(next);
      },
    }),
    [sections, section, change],
  );

  const giant = race ? "silver" : standings ? giantOf(board.scope) : giantOfLeague(league);
  const ground = places.giant[giant].ground;
  const home = settings?.municipalityLabel ?? "Local";
  const local = (area && board.data?.view?.scope?.local && board.data.view.scope.label) || home;
  const country = settings?.country ? countryName(settings.country) : "National";
  const own = player.tier;
  const emblem = guild?.guild?.emblem ?? null;
  const ink = (board: Board) => (section === board ? places.stoneInk.chosen : color.textPrimary);
  const stones: Record<Board, Omit<Stone<Board>, "value">> = {
    local: { label: local, picture: <StonePicture source={pieces.town} width={32.5} height={30} /> },
    national: { label: country, picture: <StonePicture source={pieces.mountain} width={32.5} height={30} /> },
    league: { label: "League", picture: own ? <LeagueBadge ladder="player" tier={own.rank} size={36} label={false} /> : <Icon name="award" size={26} color={ink("league")} /> },
    guilds: { label: "Guilds", picture: emblem ? <Emblem id={emblem} width={25} /> : <Icon name="shield" size={26} color={ink("guilds")} /> },
  };
  const { season: active, current } = season.data ?? {};
  return (
    <View style={styles.screen} {...(available === false ? null : swipe.panHandlers)}>
      <PlaceScreen testID="frontier-overview" place="giant" headerPlace="giantHeader" ground={ground}
        art={race || available === undefined ? restArt(giant) : standings ? standingsArt(board, look) : leagueArt(league, look, emblem)}
        contentKey={race ? "race" : standings ? `${section} ${area ?? ""} ${board.kind}` : `${section} ${league.data?.status ?? ""}`}
        header={
          race ? <GiantHeader title={available === false ? "Frontier" : "Guilds"} actions={<InfoButton onPress={() => router.push({ pathname: "/frontier/[page]", params: { page: "rules" } })} />} />
            : standings ? <StandingsHeader board={board} known={section === "local" ? local : country} onInfo={sheet.show} />
              : <LeagueHeader view={league} onInfo={sheet.show} />
        }
        footer={available === false ? null : (
          <Stones ground={!standings && league.moment?.kind === "promoted" ? "transparent" : ground} value={section} options={sections.map((value) => ({ value, ...stones[value] }))}
            onChange={(next) => (next === section && !(next === "local" && area) ? reload() : change(next))} />
        )}>
        {(bottom) => (
          <UnderScene from={race ? UNDER.rest : GIANT_HEADER} headerEnd={GIANT_HEADER} bottom={bottom}>
            {available === undefined ? null
              : race ? <GuildRace season={season} />
                : standings ? <StandingsBody board={board} coins={roundCoins(seasonPlaces.value, board.data?.view?.competition?.round)} onScope={change} />
                  : <LeagueBody view={league} />}
            {section === "guilds" && !race && season.data?.nextSeason ? <NextSeason season={season.data.nextSeason} /> : null}
          </UnderScene>
        )}
      </PlaceScreen>
      <SeasonSheet open={sheet.open} onClose={sheet.onClose} board={section} giant={giant} season={seasonPlaces.value}
        running={active ? { name: active.name, number: active.number, official: active.kind === "official", round: current?.round ?? null, rounds: active.rounds } : null} />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
