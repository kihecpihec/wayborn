// Profile tab (design/places profile 01 to 08, 25, 28): the player's camp. Their name, coins, guild, league and specialty, the
// shelf and the unicorn, one level row, Customize and the Shop, three totals and two destinations. Confirmed values come only from the server;
// adventures waiting to sync are a separate estimate (PROGRESS-04..06) and are never added to them.
import { ActivityIndicator, StyleSheet, View } from "react-native";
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
import { CampFacts, PetTag, PlaceRow, ShelfLabel, UNDER_CAMP, campArt, campGround, guildMark, type Fact } from "../places/Camp";
import { PlaceScreen, UnderScene, useLargeText } from "../places/PlaceScreen";
import { formatArea, placesArea } from "../progressDisplay";
import { AppText, Button, CoinBalance, HeaderIconButton, Icon, LeagueBadge, ModeArt, Tap, XpBar, color, haptics, layout, placeThemes, usePlaceTheme } from "../ui";
import { profileModel, type ProfileModel } from "./profileModel";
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
  const open = (path: "/username" | "/profile/settings" | "/profile/specialization" | "/profile/customize" | "/profile/shop" | "/profile/wallet" | "/profile/stats" | "/profile/collection") => {
    haptics.selection();
    router.push(path);
  };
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
  const totals = model.kind === "ready" ? [
    { value: String(model.adventures), label: "Adventures" },
    { value: model.area, label: "Explored" },
    { value: held === undefined ? "–" : held > 0 ? formatArea(placesArea(held)) : "0", label: "Held now" },
  ] : null;

  const header = (
    <View style={styles.header}>
      <Tap
        testID="profile-username"
        accessibilityRole="button"
        accessibilityLabel={displayName ? `Username: ${displayName}. Change` : "Choose a username"}
        onPress={() => open("/username")}
        style={styles.name}
      >
        <AppText variant="campName" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.shrink}>
          {displayName || "Profile"}
        </AppText>
        <Icon name="edit" size={17} color={color.textPrimary} />
      </Tap>
      <View style={styles.actions}>
        <CoinBalance size="place" balance={economy.balance} onPress={() => open("/profile/wallet")} />
        <HeaderIconButton filled icon="settings" size={21} testID="open-settings" accessibilityLabel="Settings" onPress={() => open("/profile/settings")} />
      </View>
    </View>
  );

  return (
    <PlaceScreen testID="profile-screen" place="camp" headerPlace="camp" ground={campGround} header={header}
      art={campArt({ look: economy.look, backdrop: economy.backdrop, shelf: economy.shelf, pet: economy.pet, away: !!away })}>
      {(bottom) => (
        <UnderScene from={UNDER_CAMP} headerEnd={100} bottom={bottom}>
          <ShelfLabel shelf={economy.shelf} onPress={economy.shelfEarned ? () => router.push("/profile/shelf") : undefined} />
          {economy.pet ? (
            <PetTag name={economy.petName ?? "Unicorn"} trip={away ? `On a trip  ·  ${minutesLeft(away, now)} min` : undefined} onPress={() => router.push("/profile/pet")} />
          ) : null}
          <CampFacts facts={facts} large={large} />
          <LevelBlock
            model={model}
            large={large}
            onLevel={economy.progression ? () => router.push("/profile/level") : undefined}
            onPending={() => router.navigate("/activity")}
            onRetry={() => void walks.retry()}
          />
          <View style={[large ? styles.actionsLarge : styles.pair, model.kind !== "ready" ? styles.afterMessage : model.pending ? styles.afterPending : null]}>
            <Button label="Customize" accessibilityLabel="Customize avatar" icon="shirt" onPress={() => open("/profile/customize")} style={[styles.action, !large && styles.wide]} />
            <Button variant="secondary" label="Shop" testID="open-shop" art={<Icon name="shop" size={20} color={placeThemes.camp.icon} />} onPress={() => open("/profile/shop")}
              style={[styles.action, styles.shop, !large && styles.narrow]} />
          </View>
          {totals ? (
            <View style={[styles.totals, large && styles.totalsLarge]}>
              {totals.map(({ value, label }) => (
                <View key={label} style={large ? styles.totalLarge : styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
                  <AppText variant="campTotal" align={large ? "left" : "center"} numberOfLines={1}>{value}</AppText>
                  <AppText variant="adventureUnit" tone="textSecondary" align={large ? "left" : "center"} numberOfLines={1}>{label}</AppText>
                </View>
              ))}
            </View>
          ) : null}
          <View style={totals ? styles.rows : styles.rowsAlone}>
            <PlaceRow testID="open-stats" icon="stats" title="Stats & achievements" height={49} onPress={() => open("/profile/stats")} />
            <PlaceRow testID="open-collection" icon="backpack" title="Collection" height={49} rule={false} onPress={() => open("/profile/collection")} />
          </View>
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

/** Confirmed level progress, or why it can't be shown, plus adventures waiting to sync. */
export function LevelBlock({ model, large, onLevel, onPending, onRetry }: {
  model: ProfileModel;
  large: boolean;
  /** Opens the level screen; absent while progression is not available. */
  onLevel?: () => void;
  onPending: () => void;
  onRetry: () => void;
}) {
  const place = usePlaceTheme();
  if (model.kind !== "ready") {
    const waiting = model.kind === "loading" && !model.offline;
    return (
      <View style={[styles.message, { backgroundColor: place?.surface }]} testID="profile-state">
        <View style={styles.messageIcon}>
          {waiting ? <ActivityIndicator color={color.accent} /> : <Icon name={model.kind === "failed" ? "warning" : "cloudOff"} size={21} color={place?.icon} />}
        </View>
        <View style={styles.messageText}>
          <AppText variant="cardTitle" accessibilityRole="header">{model.title}</AppText>
          <AppText variant="rowDetail" tone="textSecondary" style={styles.messageBody}>{model.body}</AppText>
          {model.kind === "failed" ? <Button variant="secondary" label="Try again" icon="retry" onPress={onRetry} style={styles.messageAction} /> : null}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.levelBlock}>
      <Tap
        disabled={!onLevel}
        accessibilityRole={onLevel ? "button" : "text"}
        accessibilityLabel={`Level ${model.level}, ${model.remainingLabel}`}
        accessibilityHint={onLevel ? "Opens your level rewards" : undefined}
        hitSlop={10}
        onPress={() => {
          haptics.selection();
          onLevel?.();
        }}
        style={large ? styles.levelLarge : styles.levelRow}
      >
        <AppText variant={large ? "campLevelLarge" : "levelTitle"} testID="profile-level">{`Level ${model.level}`}</AppText>
        <View style={styles.remaining}>
          <AppText variant="pairLabel" tone="textSecondary" testID="profile-xp">{model.remainingLabel}</AppText>
          {onLevel ? <Icon name="chevronRight" size={17} color={place?.textSecondary ?? color.textSecondary} /> : null}
        </View>
      </Tap>
      <XpBar
        levelStartXp={model.levelStartXp}
        levelEndXp={model.levelEndXp}
        confirmedXp={model.confirmedXp}
        estimatedXp={model.pending?.estimatedXp ?? 0}
        accessibilityLabel={model.accessibilityLabel}
      />
      {model.pending ? (
        <View style={styles.pending}>
          <PlaceRow
            testID="profile-pending"
            icon="cloudUpload"
            rule={false}
            title={`Waiting to sync (${model.pending.adventures})`}
            accessibilityLabel={model.pending.label}
            value={model.pending.estimatedXp ? `≈ +${model.pending.estimatedXp.toLocaleString("en")} XP` : undefined}
            valueTone="textAccent"
            accessibilityHint="Opens Activity"
            onPress={onPending}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // design/places profile 01: the name row 56 to 100, the facts 416, the level 474, its track 506, Customize 526, the
  // totals 590 and the rows from 640. 05 adds the waiting row at 520, 06 puts a message at 474.
  header: { flexDirection: "row", alignItems: "center", height: 44, marginTop: 4, marginBottom: 0, paddingHorizontal: layout.screenMargin, gap: 8 },
  name: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9, minHeight: 44 },
  shrink: { flexShrink: 1 },
  actions: { flexDirection: "row", gap: 8 },
  levelBlock: { marginTop: 14 },
  levelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 26, marginBottom: 6 },
  levelLarge: { alignItems: "flex-start", gap: 4, marginBottom: 10 },
  remaining: { flexDirection: "row", alignItems: "center", gap: 6 },
  pending: { marginTop: 6 },
  // 28: Customize 226 wide and Shop 114, 10 apart; one under the other at large text sizes.
  pair: { flexDirection: "row", gap: 10, marginTop: 12 },
  actionsLarge: { gap: 10, marginTop: 12 },
  action: { minHeight: 50 },
  wide: { flex: 226 },
  narrow: { flex: 114, paddingHorizontal: 8 },
  shop: { backgroundColor: placeThemes.camp.surface },
  afterPending: { marginTop: 8 },
  afterMessage: { marginTop: 14 },
  totals: { flexDirection: "row", marginTop: 14 },
  total: { flex: 1, gap: 1 },
  totalsLarge: { flexDirection: "column", gap: 12, marginTop: 18 },
  totalLarge: { gap: 2 },
  rows: { marginTop: 4, gap: 2 },
  rowsAlone: { marginTop: 6, gap: 2 },
  message: { flexDirection: "row", marginTop: 14, borderRadius: 16, paddingLeft: 14, paddingRight: 14, paddingTop: 14, paddingBottom: 18, minHeight: 104 },
  messageIcon: { width: 34, paddingTop: 1 },
  messageText: { flex: 1 },
  messageBody: { marginTop: 7, lineHeight: 20 },
  messageAction: { marginTop: 12, minHeight: 44 },
});
