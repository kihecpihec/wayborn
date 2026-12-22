// Profile tab (design/simplicity 01, 53, 56): name, coins and identity, the equipped character
// in its saved scene, Customize, one level row, three totals and two destinations. Confirmed
// values come only from the server; adventures waiting to sync are a separate estimate
// (PROGRESS-04..06) and are never added to them.
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { specializationLabel } from "../activityMode";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useGuild } from "../guild/GuildProvider";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import { useEconomy } from "../economy/EconomyProvider";
import { formatArea, placesArea } from "../progressDisplay";
import {
  AppText,
  Button,
  CoinBalance,
  Figures,
  FlatRow,
  Icon,
  RaisedSurface,
  XpBar,
  type IconName,
  color,
  haptics,
  layout,
} from "../ui";
import { profileModel, type ProfileModel } from "./profileModel";
import { LeaguePill, PairRow, ProfileScene, useOwnLeagueTier } from "./parts";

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
  const guildState = useGuild().state;
  const { displayName } = useTerritoryProfile();
  const economy = useEconomy();
  const model = useProfileModel();
  const league = useOwnLeagueTier();
  const open = (
    path:
      | "/username"
      | "/profile/settings"
      | "/profile/specialization"
      | "/profile/customize"
      | "/profile/wallet"
      | "/profile/stats"
      | "/profile/collection",
  ) => {
    haptics.selection();
    router.push(path);
  };
  const guild = guildState?.guild;
  const specialty = specializationLabel(specialization);

  // design/journeys 01 (with league and guild) and 53 (first profile: no league, no guild).
  // Positions are the frame's, measured from the safe area (the frame's status bar ends at 52).
  const header = (
    <View style={styles.header}>
      <Pressable
        testID="profile-username"
        accessibilityRole="button"
        accessibilityLabel={
          displayName ? `Username: ${displayName}. Change` : "Choose a username"
        }
        onPress={() => open("/username")}
        style={styles.name}
      >
        <AppText
          variant="profileName"
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={styles.shrink}
        >
          {displayName || "Profile"}
        </AppText>
        <Icon name="edit" size={17} color={color.textSecondary} />
      </Pressable>
      <CoinBalance
        balance={economy.balance}
        onPress={() => open("/profile/wallet")}
      />
      <Pressable
        testID="open-settings"
        accessibilityRole="button"
        accessibilityLabel="Settings"
        onPress={() => open("/profile/settings")}
        style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
      >
        <Icon name="settings" size={22} color={color.textPrimary} />
      </Pressable>
    </View>
  );

  return (
    <TabScreen title="Profile" header={header}>
      <View style={styles.page}>
        <ProfileScene look={economy.look} backdrop={economy.backdrop} pet={economy.pet} raised={!!league}>
          {league && (
            <LeaguePill
              tier={league}
              onPress={() => router.push({ pathname: "/frontier", params: { section: "league" } })}
            />
          )}
        </ProfileScene>
        <View style={styles.identity}>
          <PairRow
            guild={guild}
            onGuild={() => router.navigate("/guild")}
            right={{
              testID: "profile-specialization",
              icon: specialtyIcon[specialization],
              iconColor: color.accent,
              label: "Specialty",
              value: specialty,
              accessibilityLabel: `Specialization: ${specialty}. Change`,
              accessibilityHint: "Opens the specialization choice",
              onPress: () => open("/profile/specialization"),
            }}
          />
        </View>
        <Button
          label="Customize"
          accessibilityLabel="Customize avatar"
          icon="shirt"
          onPress={() => open("/profile/customize")}
          style={styles.customize}
        />
        <ProgressBlock
          model={model}
          onLevel={
            economy.progression
              ? () => router.push("/profile/level")
              : undefined
          }
          onPending={() => router.navigate("/activity")}
          onRetry={() => void walks.retry()}
        />
        {model.kind === "ready" ? (
          <View style={styles.figures}>
            <Figures
              items={[
                { value: String(model.adventures), label: "Adventures" },
                { value: model.area, label: "Explored" },
                {
                  value: !economy.records
                    ? "–"
                    : economy.records.territoryCells > 0
                      ? formatArea(placesArea(economy.records.territoryCells))
                      : "0",
                  label: "Held now",
                },
              ]}
            />
          </View>
        ) : null}
        <View>
          <FlatRow
            testID="open-stats"
            icon="stats"
            title="Stats & achievements"
            ruled
            onPress={() => open("/profile/stats")}
          />
          <FlatRow
            testID="open-collection"
            icon="backpack"
            title="Collection"
            ruled
            onPress={() => open("/profile/collection")}
          />
        </View>
      </View>
    </TabScreen>
  );
}

const specialtyIcon = {
  walker: "walker",
  runner: "run",
  cyclist: "cycle",
} as const satisfies Record<string, IconName>;

/** Confirmed level progress, or why it can't be shown, plus adventures waiting to sync. */
export function ProgressBlock({
  model,
  onLevel,
  onPending,
  onRetry,
}: {
  model: ProfileModel;
  /** Opens the level screen; absent while progression is not available. */
  onLevel?: () => void;
  onPending: () => void;
  onRetry: () => void;
}) {
  if (model.kind !== "ready")
    return (
      <RaisedSurface style={styles.state} testID="profile-state">
        {model.kind === "loading" && !model.offline && (
          <ActivityIndicator color={color.accent} />
        )}
        <AppText variant="noticeTitle" accessibilityRole="header">
          {model.title}
        </AppText>
        <AppText variant="body" tone="textSecondary">
          {model.body}
        </AppText>
        {model.kind === "failed" && (
          <Button
            variant="secondary"
            label="Try again"
            icon="retry"
            onPress={onRetry}
          />
        )}
      </RaisedSurface>
    );

  return (
    <View style={styles.levelBlock}>
      <Pressable
        disabled={!onLevel}
        accessibilityRole={onLevel ? "button" : "text"}
        accessibilityLabel={`Level ${model.level}, ${model.remainingLabel}`}
        accessibilityHint={onLevel ? "Opens your level rewards" : undefined}
        hitSlop={10}
        onPress={() => {
          haptics.selection();
          onLevel?.();
        }}
        style={styles.levelRow}
      >
        <AppText
          variant="levelTitle"
          testID="profile-level"
        >{`Level ${model.level}`}</AppText>
        <View style={styles.remaining}>
          <AppText variant="pairLabel" tone="textSecondary" testID="profile-xp">
            {model.remainingLabel}
          </AppText>
          {onLevel ? (
            <Icon name="chevronRight" size={18} color={color.textSecondary} />
          ) : null}
        </View>
      </Pressable>
      <XpBar
        levelStartXp={model.levelStartXp}
        levelEndXp={model.levelEndXp}
        confirmedXp={model.confirmedXp}
        estimatedXp={model.pending?.estimatedXp ?? 0}
        accessibilityLabel={model.accessibilityLabel}
      />
      {model.pending ? (
        <View style={styles.pending}>
          <FlatRow
            testID="profile-pending"
            icon="cloudUpload"
            title={`Waiting to sync (${model.pending.adventures})`}
            accessibilityLabel={model.pending.label}
            value={
              model.pending.estimatedXp
                ? `≈ +${model.pending.estimatedXp.toLocaleString("en")} XP`
                : undefined
            }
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
  // Name row: frame y 60–100 (safe area 52 + the screen's 8 pt top padding).
  header: {
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    marginTop: -3,
    marginBottom: 3,
    paddingLeft: layout.screenMargin,
    paddingRight: 14,
  },
  name: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
  },
  shrink: { flexShrink: 1 },
  settings: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 13,
  },
  pressed: { opacity: 0.65 },
  // The tab body adds 14 pt under the header; the frame's scene starts 12 pt below the name row.
  page: { marginTop: -2 },
  identity: { marginTop: 10.25 },
  customize: { marginTop: 11 },
  levelBlock: { gap: 0, marginTop: 22, paddingHorizontal: 2 },
  figures: { marginTop: 19, marginHorizontal: -4, height: 67 },
  levelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    height: 29,
    marginBottom: 10,
  },
  remaining: { flexDirection: "row", alignItems: "center", gap: 10 },
  state: { padding: 16, gap: 8, marginTop: 19 },
  pending: { marginTop: 12 },
});
