// Profile tab (PRF-01): name, coins, specialization, confirmed level and XP, the equipped character,
// and Achievements / Collection / Records. Confirmed values come only from the server; adventures
// waiting to sync are a separate estimate (PROGRESS-04..06) and are never added to them.
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { defaultModeFor, specializationLabel } from "../activityMode";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useGuild } from "../guild/GuildProvider";
import { GuildChip } from "../guild/parts";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import { itemIcon, miniSprite } from "../avatar/sprites";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { useEconomy } from "../economy/EconomyProvider";
import { nextLevelReward } from "../progression/model";
import { Group, RewardRow } from "../progression/parts";
import { levelXp } from "../progression/rules";
import { SYMBOL_ICONS } from "../showcase/sources.generated";
import { CollectionPreview } from "../economy/CollectionPreview";
import { AchievementList, RecordList } from "../economy/ProfileSegments";
import { formatArea, placesArea } from "../progressDisplay";
import {
  AppText,
  AvatarWorldPresence,
  Button,
  Capsule,
  CoinBalance,
  GlassRoundButton,
  Icon,
  ListGroup,
  ListRow,
  ProfileHeroCard,
  RaisedSurface,
  Segmented,
  XpBar,
  color,
  haptics,
  layout,
} from "../ui";
import { profileModel, type ProfileModel } from "./profileModel";

const mapTile = require("../../assets/ui/map-style-pixel.png");
type Segment = "achievements" | "collection" | "records";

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
  const [segment, setSegment] = useState<Segment>("collection");
  const model = useProfileModel();
  const open = (path: "/username" | "/profile/settings" | "/profile/specialization" | "/profile/customize" | "/profile/wallet") => {
    haptics.selection();
    router.push(path);
  };

  const nextReward = economy.progression ? nextLevelReward(economy.progression.level) : null;

  const header = (
    <View style={styles.header}>
      <Pressable
        testID="profile-username"
        accessibilityRole="button"
        accessibilityLabel={displayName ? `Username: ${displayName}. Change` : "Choose a username"}
        onPress={() => open("/username")}
        style={styles.grow}
      >
        <AppText variant="profileName" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {displayName || "Profile"}
        </AppText>
        {displayName === null ? (
          <AppText variant="caption" tone="textAccent">
            Choose a username
          </AppText>
        ) : null}
      </Pressable>
      <CoinBalance balance={economy.balance} onPress={() => open("/profile/wallet")} />
      <GlassRoundButton icon="settings" accessibilityLabel="Settings" testID="open-settings" onPress={() => open("/profile/settings")} />
    </View>
  );

  return (
    <TabScreen title="Profile" header={header}>
      <View style={styles.levelRow}>
        <Pressable
          testID="profile-specialization"
          accessibilityRole="button"
          accessibilityLabel={`Specialization: ${specializationLabel(specialization)}. Change`}
          accessibilityHint="Opens the specialization choice"
          hitSlop={8}
          onPress={() => open("/profile/specialization")}
          style={styles.specialization}
        >
          <Capsule label={specializationLabel(specialization)} icon={defaultModeFor(specialization)} />
          <Icon name="chevronUpDown" size={14} color={color.textSecondary} />
        </Pressable>
        {guildState?.guild ? <GuildChip testID="profile-guild" name={guildState.guild.name} emblem={guildState.guild.emblem} onPress={() => router.navigate("/guild")} /> : null}
        {model.kind === "ready" ? (
          <Pressable disabled={!economy.progression} accessibilityRole={economy.progression ? "button" : "text"}
            accessibilityHint={economy.progression ? "Opens your level rewards" : undefined} hitSlop={10}
            onPress={() => router.push("/profile/level")} style={styles.specialization}>
            <AppText variant="profileLevel" tone="textAccent" testID="profile-level">{`LV ${model.level}`}</AppText>
            {economy.progression ? <Icon name="chevronRight" size={14} color={color.textSecondary} /> : null}
          </Pressable>
        ) : null}
      </View>
      <ProgressBlock model={model} onPending={() => router.navigate("/activity")} onRetry={() => void walks.retry()} />
      <ProfileHeroCard
        testID="profile-hero"
        scene={<CharacterShowcase look={economy.look} backdrop={economy.backdrop} height={224} footX={82} footInset={16} fade={[45, 100]} cell={174 / 26} style={styles.scene} />}
        stats={
          model.kind === "ready"
            ? [
                { value: model.area, label: "Explored" },
                ...(economy.records
                  ? [{ value: formatArea(placesArea(economy.records.territoryCells)), label: "Territory held" }]
                  : []),
                { value: String(model.adventures), label: "Adventures" },
              ]
            : []
        }
      />
      <View style={styles.customize}>
        <Button label="Customize avatar" icon="shirt" onPress={() => open("/profile/customize")} style={styles.grow} />
        <View style={styles.mapTile} accessible accessibilityRole="image" accessibilityLabel="Your avatar on the map">
          <Image source={mapTile} resizeMode="cover" style={styles.backdrop} />
          <View style={styles.mapAvatar}>
            <AvatarWorldPresence source={miniSprite(economy.look)} decorative />
          </View>
        </View>
      </View>

      <Segmented
        label="Profile sections"
        value={segment}
        onChange={setSegment}
        options={[
          { value: "achievements", label: "Achievements" },
          { value: "collection", label: "Collection" },
          { value: "records", label: "Records" },
        ]}
      />
      {segment === "collection" && nextReward ? (
        <Group>
          <RewardRow testID="next-level-reward" image={nextReward.id ? itemIcon(nextReward.id) : SYMBOL_ICONS.expedition} title="Next level reward"
            detail={`${nextReward.name} · ${Math.max(0, levelXp(nextReward.level) - economy.progression!.xp).toLocaleString("en")} XP left`}
            onPress={() => router.push("/profile/level")} />
        </Group>
      ) : null}
      {segment === "collection" ? <CollectionPreview /> : segment === "achievements" ? <AchievementList /> : <RecordList />}
      <ListGroup><ListRow label="Season history" icon="history" onPress={()=>router.push({pathname:"/frontier",params:{page:"history"}})}/></ListGroup>
    </TabScreen>
  );
}

/** Confirmed level progress, or why it can't be shown, plus adventures waiting to sync. */
export function ProgressBlock({
  model,
  onPending,
  onRetry,
}: {
  model: ProfileModel;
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
    <>
      <View style={styles.levelBlock}>
        <XpBar
          levelStartXp={model.levelStartXp}
          levelEndXp={model.levelEndXp}
          confirmedXp={model.confirmedXp}
          estimatedXp={model.pending?.estimatedXp ?? 0}
          accessibilityLabel={model.accessibilityLabel}
        />
        <View style={styles.captions}>
          <AppText variant="caption" tone="textSecondary" style={styles.grow} testID="profile-xp">{model.xpLabel}</AppText>

          <AppText variant="cardStat" tone="textSecondary">
            {model.remainingLabel.replace(" to level", " XP to level")}
          </AppText>
        </View>
      </View>
      {model.pending ? (
        <ListGroup>
          <ListRow
            icon="cloudUpload"
            iconFill={color.tileNeutral}
            label={`Waiting to sync (${model.pending.adventures})`}
            accessibilityLabel={model.pending.label}
            value={model.pending.estimatedXp ? `≈ +${model.pending.estimatedXp.toLocaleString("en")} XP` : undefined}
            accessibilityHint="Opens Activity"
            onPress={onPending}
            testID="profile-pending"
          />
        </ListGroup>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  scene: { position: "absolute", left: 0, right: 0, top: 0, borderWidth: 0 },
  backdrop: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%" },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: layout.screenMargin },
  grow: { flex: 1 },
  levelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: -4 },
  specialization: { flexDirection: "row", alignItems: "center", gap: 6 },
  levelBlock: { gap: 8 },
  captions: { flexDirection: "row", gap: 8 },
  state: { padding: 16, gap: 8 },
  customize: { flexDirection: "row", gap: 24, alignItems: "center" },
  mapTile: {
    width: 52,
    height: 54,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: color.strokeSheet,
    alignItems: "center",
  },
  mapAvatar: { marginTop: -7 },
  match: { flexDirection: "row", alignItems: "center", gap: 8 },
});
