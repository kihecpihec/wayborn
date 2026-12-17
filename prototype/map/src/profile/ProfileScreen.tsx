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
import { SceneShowcase } from "../showcase/SceneShowcase";
import { useEconomy } from "../economy/EconomyProvider";
import { formatArea, placesArea } from "../progressDisplay";
import {
  AppText,
  Button,
  CoinBalance,
  Figures,
  FlatRow,
  GlassRoundButton,
  Icon,
  RaisedSurface,
  Rule,
  TextAction,
  XpBar,
  color,
  haptics,
  layout,
} from "../ui";
import { profileModel, type ProfileModel } from "./profileModel";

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
      downloaded: sync.snapshot.lastReport !== null && sync.snapshot.lastReport.paused === null,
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
  const open = (path: "/username" | "/profile/settings" | "/profile/specialization" | "/profile/customize" | "/profile/wallet" | "/profile/stats" | "/profile/collection") => {
    haptics.selection();
    router.push(path);
  };
  const guild = guildState?.guild;

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Pressable
          testID="profile-username"
          accessibilityRole="button"
          accessibilityLabel={displayName ? `Username: ${displayName}. Change` : "Choose a username"}
          onPress={() => open("/username")}
          style={styles.name}
        >
          <AppText variant="profileName" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.shrink}>
            {displayName || "Profile"}
          </AppText>
          <Icon name="edit" size={18} color={color.textSecondary} />
        </Pressable>
        <CoinBalance balance={economy.balance} onPress={() => open("/profile/wallet")} />
        <GlassRoundButton icon="settings" accessibilityLabel="Settings" testID="open-settings" onPress={() => open("/profile/settings")} />
      </View>
      <View style={styles.identity}>
        <Pressable
          testID="profile-specialization"
          accessibilityRole="button"
          accessibilityLabel={`Specialization: ${specializationLabel(specialization)}. Change`}
          accessibilityHint="Opens the specialization choice"
          hitSlop={14}
          onPress={() => open("/profile/specialization")}
        >
          <AppText variant="link" tone="textSecondary">{specializationLabel(specialization)}</AppText>
        </Pressable>
        {guild ? (
          <>
            <AppText variant="link" tone="textSecondary" accessibilityElementsHidden>·</AppText>
            <Pressable testID="profile-guild" accessibilityRole="button" accessibilityLabel={`Guild: ${guild.name}`} hitSlop={14} onPress={() => router.navigate("/guild")} style={styles.shrink}>
              <AppText variant="link" tone="textSecondary" numberOfLines={1}>{guild.name}</AppText>
            </Pressable>
          </>
        ) : null}
        {displayName === null ? <TextAction label="Choose a username" onPress={() => open("/username")} /> : null}
      </View>
    </View>
  );

  return (
    <TabScreen title="Profile" header={header}>
      <View style={styles.hero} testID="profile-hero">
        <SceneShowcase bleed look={economy.look} backdrop={economy.backdrop} />
      </View>
      <Button label="Customize" accessibilityLabel="Customize avatar" icon="shirt" onPress={() => open("/profile/customize")} />
      <ProgressBlock model={model} onLevel={economy.progression ? () => router.push("/profile/level") : undefined}
        onPending={() => router.navigate("/activity")} onRetry={() => void walks.retry()} />
      {model.kind === "ready" ? (
        <View style={styles.figures}>
          <Figures
            items={[
              { value: String(model.adventures), label: "Adventures" },
              { value: model.area, label: "Explored" },
              { value: economy.records ? formatArea(placesArea(economy.records.territoryCells)) : "–", label: "Held now" },
            ]}
          />
        </View>
      ) : null}
      <View style={styles.links}>
        <Rule style={styles.linksRule} />
        <FlatRow testID="open-stats" icon="stats" title="Stats & achievements" height={55} onPress={() => open("/profile/stats")} />
        <FlatRow testID="open-collection" icon="backpack" title="Collection" height={55} onPress={() => open("/profile/collection")} />
      </View>
    </TabScreen>
  );
}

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
        {model.kind === "loading" && !model.offline && <ActivityIndicator color={color.accent} />}
        <AppText variant="noticeTitle" accessibilityRole="header">
          {model.title}
        </AppText>
        <AppText variant="body" tone="textSecondary">
          {model.body}
        </AppText>
        {model.kind === "failed" && <Button variant="secondary" label="Try again" icon="retry" onPress={onRetry} />}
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
        <AppText variant="profileLevel" tone="textAccent" testID="profile-level">{`Level ${model.level}`}</AppText>
        <View style={styles.remaining}>
          <AppText variant="pairValue" testID="profile-xp">{model.remainingLabel}</AppText>
          {onLevel ? <Icon name="chevronRight" size={16} color={color.textSecondary} /> : null}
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
        <FlatRow
          testID="profile-pending"
          icon="cloudUpload"
          title={`Waiting to sync (${model.pending.adventures})`}
          accessibilityLabel={model.pending.label}
          value={model.pending.estimatedXp ? `≈ +${model.pending.estimatedXp.toLocaleString("en")} XP` : undefined}
          valueTone="textAccent"
          accessibilityHint="Opens Activity"
          onPress={onPending}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // design/simplicity 01: the name row starts a little above a tab title, the scene at y 128.
  header: { paddingHorizontal: layout.screenMargin, marginTop: -7 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: layout.glassButtonSize },
  name: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: layout.glassButtonSize },
  shrink: { flexShrink: 1 },
  identity: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, minHeight: 20, marginTop: -3 },
  hero: { marginTop: 5, marginBottom: 7 },
  levelBlock: { gap: 11, marginTop: 18 },
  figures: { marginTop: 14 },
  links: { marginTop: 10 },
  linksRule: { marginBottom: 7 },
  levelRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  remaining: { flexDirection: "row", alignItems: "center", gap: 6 },
  state: { padding: 16, gap: 8 },
});
