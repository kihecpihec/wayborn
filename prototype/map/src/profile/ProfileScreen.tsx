// Profile tab, M2 coin-free (plan step 8): PRF-01 without its M3 to M5 content (A-40). Confirmed
// level, XP, discovered area and places, completed adventures and confirmed distance come from the
// account's confirmed progress; adventures waiting to sync are a separate estimate (PROGRESS-04..06).
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { TabScreen } from "../navigation/TabScreen";
import { defaultModeFor, specializationLabel } from "../activityMode";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useSync } from "../SyncProvider";
import { useOnline } from "../useOnline";
import { useWalkSession } from "../WalkSession";
import {
  AppText,
  Button,
  GlassRoundButton,
  ListGroup,
  ListRow,
  ProfileHeroCard,
  RaisedSurface,
  XpBar,
  color,
  haptics,
} from "../ui";
import { profileModel, type ProfileModel } from "./profileModel";

export function ProfileScreen() {
  const router = useRouter();
  const { walks } = useWalkSession();
  const sync = useSync();
  const online = useOnline();
  const { specialization } = useSpecialization();
  const { displayName } = useTerritoryProfile();
  const model = profileModel({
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

  const settings = (
    <GlassRoundButton
      icon="settings"
      accessibilityLabel="Settings"
      testID="open-settings"
      onPress={() => {
        haptics.selection();
        router.push("/profile/settings");
      }}
    />
  );

  return (
    <TabScreen title="Profile" headerAccessory={settings}>
      <ListGroup>
        <ListRow
          testID="profile-username"
          icon="person"
          iconFill={color.tileBlue}
          label="Username"
          value={displayName === undefined ? "…" : (displayName ?? "Choose")}
          onPress={() => {
            haptics.selection();
            router.push("/username");
          }}
        />
        <ListRow
          testID="profile-specialization"
          icon={defaultModeFor(specialization)}
          iconFill={color.tileGreen}
          label={specializationLabel(specialization)}
          value="Change"
          accessibilityLabel={`Specialization: ${specializationLabel(specialization)}. Change`}
          accessibilityHint="Opens the specialization choice"
          onPress={() => {
            haptics.selection();
            router.push("/profile/specialization");
          }}
        />
      </ListGroup>
      <ProfileBody model={model} onPending={() => router.navigate("/activity")} onRetry={() => void walks.retry()} />
    </TabScreen>
  );
}

/** Profile content below the title (PRF-01, M2): every state of `profileModel`. */
export function ProfileBody({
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
      <>
        <ProfileHeroCard stats={[]} testID="profile-hero" />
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
      </>
    );

  return (
    <>
      <View style={styles.levelRow}>
        <AppText variant="caption" tone="textTertiary" style={styles.grow}>
          Confirmed by Wayborn
        </AppText>
        <AppText variant="profileLevel" tone="textAccent" testID="profile-level">{`LV ${model.level}`}</AppText>
      </View>
      <View style={styles.levelBlock}>
        <XpBar
          levelStartXp={model.levelStartXp}
          levelEndXp={model.levelEndXp}
          confirmedXp={model.confirmedXp}
          estimatedXp={model.pending?.estimatedXp ?? 0}
          accessibilityLabel={model.accessibilityLabel}
        />
        <View style={styles.captions}>
          <AppText variant="cardStat" tone="textSecondary" style={styles.grow} testID="profile-xp">
            {model.xpLabel}
          </AppText>
          <AppText variant="cardStat" tone="textSecondary">
            {model.remainingLabel}
          </AppText>
        </View>
      </View>
      <ProfileHeroCard
        testID="profile-hero"
        stats={[
          { value: model.area, label: "Discovered, lifetime" },
          { value: model.placeCount, label: "Places discovered", accessibilityLabel: `${model.places} discovered` },
          { value: String(model.adventures), label: "Adventures completed" },
        ]}
      />
      <ListGroup>
        <ListRow icon="route" iconFill={color.tileBlue} label="Distance, confirmed" value={model.distance} testID="profile-distance" />
        {model.pending ? (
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
        ) : null}
      </ListGroup>
      <AppText variant="footnote" tone="textTertiary" style={styles.footnote}>
        {model.pending
          ? "Totals count adventures Wayborn has confirmed. Estimates (≈) are added only when they're confirmed."
          : "Totals count adventures Wayborn has confirmed."}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  levelRow: { flexDirection: "row", alignItems: "center", marginTop: -4 },
  grow: { flex: 1 },
  levelBlock: { gap: 8, marginBottom: 8 },
  captions: { flexDirection: "row", gap: 8 },
  state: { padding: 16, gap: 8 },
  footnote: { paddingHorizontal: 16 },
});
