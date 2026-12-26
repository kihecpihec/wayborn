// Profile tab (design/places/wardrobe, over design/places profile 01 to 08, 25): the player's camp under one panel with their
// level, name, coins and Settings; then guild, league and specialty, the four pages and three numbers. Confirmed values come
// only from the server; adventures waiting to sync are a separate estimate (PROGRESS-04..06) and are never added to them.
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { defaultModeFor, specializationLabel } from "../activityMode";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useGuild } from "../guild/GuildProvider";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import { useEconomy } from "../economy/EconomyProvider";
import { minutesLeft } from "../pets/model";
import { useServerNow } from "../pets/useServerNow";
import { CampFacts, PetTag, ShelfLabel, UNDER_CAMP, campArt, campGround, guildMark, type Fact } from "../places/Camp";
import { PlaceScreen, UnderScene, useLargeText } from "../places/PlaceScreen";
import { formatCells } from "../progressDisplay";
import { Flag } from "../economy/FlagSection";
import { Icon, LeagueBadge, MapImage, ModeArt, color, flags, layout } from "../ui";
import { ProfileNotice, ProfilePanel, ProfileTotals, ProfileWays, type ProfileTotal } from "./ProfilePanel";
import { profileModel } from "./profileModel";
import { useOwnLeagueTier } from "./useOwnLeagueTier";

/** The confirmed level and totals as this device knows them; shared by Profile and Goals. */
export function useProfileModel() {
  const { walks } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  return profileModel({
    status: walks.status,
    progress: walks.progress,
    results: walks.results,
    entries: walks.entries,
    confirmed: walks.confirmed,
    waitingCells: walks.waitingCells,
    discoveryIncomplete: walks.discoveryIncomplete,
    sync: {
      availability: sync.snapshot.availability,
      downloaded:
        sync.snapshot.lastReport !== null &&
        sync.snapshot.lastReport.paused === null,
    },
    online,
  });
}

export function ProfileScreen() {
  const router = useRouter();
  const { walks } = useWalkSession();
  const { specialization } = useSpecialization();
  const guild = useGuild().state?.guild;
  const { displayName } = useTerritoryProfile();
  const economy = useEconomy();
  const model = useProfileModel();
  const league = useOwnLeagueTier();
  const large = useLargeText();
  const trip = economy.petTrip;
  const now = useServerNow(trip?.offset ?? 0, trip?.state.away ? 5_000 : undefined);
  /** Its place on the rug is empty until it is back. */
  const away = trip?.state.away && trip.state.away.dueAt > now ? trip.state.away : null;
  const specialty = specializationLabel(specialization);
  const facts: Fact[] = [
    guild
      ? { key: "guild", kind: "Guild", testID: "profile-guild", text: guild.name, label: `Guild: ${guild.name}`, hint: "Opens the guild", mark: guildMark(guild.emblem), onPress: () => router.navigate("/guild") }
      : { key: "guild", kind: "Guild", testID: "profile-guild", text: "No guild", label: "Guild: No guild", hint: "Opens Guild to find one", quiet: true,
        mark: (size) => <Icon name="shieldOff" size={size - 2} color={color.textSecondary} />, onPress: () => router.navigate("/guild") },
    ...(league ? [{ key: "league", kind: "League", testID: "profile-league", text: league.name, label: `${league.name} League`, hint: "Opens your league race",
      mark: (size: number) => <LeagueBadge ladder="player" tier={league.rank} size={size + 8} label={false} />,
      onPress: () => router.navigate({ pathname: "/frontier", params: { section: "league" } }) }] : []),
    { key: "specialty", kind: "Specialty", testID: "profile-specialization", text: specialty, label: `Specialization: ${specialty}. Change`, hint: "Opens the specialization choice",
      mark: (size) => <ModeArt mode={defaultModeFor(specialization)} size={size + 4} />, onPress: () => router.push("/profile/specialization") },
  ];
  const held = economy.records?.territoryCells;
  const flag = flags[economy.flag ?? "green"];
  const totals: ProfileTotal[] | null = model.kind === "ready" ? [
    { value: String(model.adventures), label: "Adventures", art: <MapImage source={BOOT} width={34} height={32} /> },
    { value: model.placeCount, spoken: model.area, label: "Explored", art: <MapImage source={MAP} width={44} height={36} /> },
    { value: held === undefined ? "–" : held.toLocaleString("en"), spoken: held === undefined ? "not loaded yet" : held > 0 ? formatCells(held) : "0", label: "Held now", art: <Flag colour={flag} size={2.5} /> },
  ] : null;

  return (
    <PlaceScreen testID="profile-screen" place="camp" headerPlace="camp" ground={campGround}
      header={
        <View style={styles.header}>
          <ProfilePanel name={displayName} model={model} balance={economy.balance} onName={() => router.push("/username")}
            onLevel={economy.progression ? () => router.push("/profile/level") : undefined} onCoins={() => router.push("/profile/wallet")} onSettings={() => router.push("/profile/settings")} />
        </View>
      }
      art={campArt({ look: economy.look, backdrop: economy.backdrop, shelf: economy.shelf, pet: economy.pet, away: !!away }, HEADER_END)}>
      {(bottom) => (
        <UnderScene from={UNDER_CAMP} headerEnd={HEADER_END} bottom={bottom}>
          <ShelfLabel shelf={economy.shelf} headerEnd={HEADER_END} onPress={economy.shelfEarned ? () => router.push("/profile/shelf") : undefined} />
          {economy.pet ? (
            <PetTag headerEnd={HEADER_END} name={economy.petName ?? "Unicorn"} trip={away ? `On a trip  ·  ${minutesLeft(away, now)} min` : undefined} onPress={() => router.push("/profile/pet")} />
          ) : null}
          <CampFacts facts={facts} large={large} />
          {model.kind !== "ready" || model.pending ? (
            <View style={styles.notice}><ProfileNotice model={model} onPending={() => router.navigate("/activity")} onRetry={() => void walks.retry()} /></View>
          ) : null}
          <View style={styles.ways}>
            <ProfileWays ways={[
              { page: "customize", word: "Customize", label: "Customize avatar", testID: "open-customize", onPress: () => router.push("/profile/customize") },
              { page: "shop", word: "Shop", testID: "open-shop", onPress: () => router.push("/profile/shop") },
              { page: "stats", word: "Stats", testID: "open-stats", onPress: () => router.push("/profile/stats") },
              { page: "collection", word: "Collection", testID: "open-collection", onPress: () => router.push("/profile/collection") },
            ]} />
          </View>
          {totals ? <View style={styles.totals}><ProfileTotals totals={totals} /></View> : null}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const BOOT = require("../../assets/places/wardrobe/boot-small.png");
const MAP = require("../../assets/places/wardrobe/map-small.png");
/** The frame's y where the panel ends. */
const HEADER_END = 114;
// design/places/wardrobe: the panel 54 to 114, the facts 416 to 460, the ways from 466 and the numbers from 630.
const styles = StyleSheet.create({
  header: { marginTop: 2, paddingHorizontal: layout.screenMargin },
  notice: { marginTop: 8 },
  ways: { marginTop: 6 },
  totals: { marginTop: 18 },
});
