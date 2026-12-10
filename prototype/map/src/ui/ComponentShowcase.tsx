// Development-only design system showcase. Mounted by src/app/_layout.tsx only when
// __DEV__ and EXPO_PUBLIC_UI_SHOWCASE=1 (npm run showcase:iphone). It has no account,
// walk or sync access. All names, numbers and copy are illustrative design samples,
// never seed data or production rules.
import { StatusBar } from "expo-status-bar";
import React, { useState, type ReactNode } from "react";
import { Alert, Modal, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "./AppText";
import {
  AvatarIdentity,
  AvatarPortrait,
  AvatarWorldPresence,
  PlayerChip,
} from "./Avatar";
import {
  Button,
  GlassRoundButton,
  GoogleButton,
  OrDivider,
  TextLink,
} from "./Button";
import { Chip, GpsStatusChip, SyncStatusChip } from "./Chip";
import { ActiveAdventureBanner, AdventureCard, MapNotice } from "./Discovery";
import { haptics } from "./haptics";
import { AdventurePanel, DiscoveryEstimateChip, MapHud } from "./WorldMap";
import { AdventureResultView } from "../AdventureResult";
import { resultModel } from "../adventureResult";
import { ProgressBlock } from "../profile/ProfileScreen";
import { profileModel } from "../profile/profileModel";
import { SignOutSheetView } from "../profile/SignOutSheet";
import { signOutModel } from "../profile/signOutModel";
import type { ExpeditionResult } from "../contracts/expedition";
import {
  LargeTitleHeader,
  NavHeader,
  SectionHeader,
  SectionLabel,
} from "./Headers";
import { ListGroup, ListRow } from "./List";
import { PageDots, StepProgress, Stat, XpBar } from "./Progress";
import {
  FloatingPanel,
  IconTile,
  RaisedSurface,
  ScreenBackground,
  SheetSurface,
} from "./Surfaces";
import { TextField } from "./TextField";
import { color, layout, palette } from "./tokens";
import { typography, type TypographyVariant } from "./typography";
import type {
  GpsStatusState,
  MapNoticeKind,
  SyncStatusState,
} from "./statusAppearance";

const note = () => {};

// Copy as drawn on page 03 (board CHaN0). Production sync copy comes from syncCopy.ts.
const SYNC_SAMPLES: [SyncStatusState, string][] = [
  ["waiting", "Saved on this device · waiting to sync"],
  ["saving", "Saving on this device…"],
  ["uploading", "Uploading to Wayborn…"],
  ["retrying", "Couldn't sync yet · retrying at 18:52"],
  ["clock", "Check your phone's date and time"],
  ["signin", "Sign in again to continue syncing"],
  ["offline", "Offline · syncs when connected"],
  ["confirmed", "Confirmed · 5 new places · +50 XP"],
  ["rejected", "Not accepted · still on this device"],
];

const GPS_SAMPLES: [GpsStatusState, string][] = [
  ["good", "GPS good · Recording"],
  ["acquiring", "Waiting for a valid GPS fix…"],
  ["weak", "Weak GPS · not counting"],
  ["lost", "GPS lost · not counting"],
  ["offline", "Offline · recording on this device"],
  ["paused", "Paused · not recording"],
];

const NOTICE_SAMPLES: [MapNoticeKind, string, string, string?][] = [
  [
    "weak-gps",
    "Weak GPS signal",
    "Movement isn't counted until the signal improves. The gap is never filled in.",
  ],
  [
    "gps-lost",
    "GPS signal lost",
    "Your adventure is paused. Resume when you have a clear signal.",
    "Resume",
  ],
  [
    "gps-unavailable",
    "GPS unavailable",
    "No valid fix yet. Try again when you have a clear view of the sky.",
    "Try again",
  ],
  [
    "permission",
    "Location is off for Wayborn",
    "Allow location while using the app to start an adventure. The map stays available.",
    "Settings",
  ],
  [
    "offline",
    "You're offline",
    "Recording continues on this device. Map areas you haven't loaded may be blank.",
  ],
  [
    "tiles",
    "Map tiles unavailable",
    "Your adventure is still recording. The map retries on its own.",
    "Retry",
  ],
  [
    "storage",
    "Storage is unavailable",
    "Wayborn can't save adventures right now. Retry before starting one.",
    "Retry",
  ],
  [
    "sample-cap",
    "Long adventure continued",
    "The first part was saved for upload and a new adventure started here. No ground between them counts.",
  ],
];

const TYPE_SAMPLES: [TypographyVariant, string][] = [
  ["largeTitle", "Activity"],
  ["totalReward", "+60 XP"],
  ["title", "Adventure complete"],
  ["stat", "2.31 km"],
  ["level", "LV 12"],
  ["primaryButton", "Primary button · Nunito 800"],
  ["cardTitle", "Walk · Today, 18:20"],
  ["rowLabel", "Row label · Nunito 700"],
  ["fieldValue", "traveler@example.com"],
  ["body", "Body · ≈ 6 places · 1.3 ha"],
  ["subtitle", "Private to you · synced across your devices"],
  ["caption", "Level 12 · 7,480 / 7,800 XP confirmed"],
  ["sectionLabel", "Section label"],
  ["overline", "Total · estimate (≈)"],
];

const SWATCHES: [string, string][] = [
  ["ink", palette.ink],
  ["night", palette.night],
  ["abyss", palette.abyss],
  ["card", color.surfaceCard],
  ["gold", palette.gold],
  ["gold-deep", palette.goldDeep],
  ["green", palette.green],
  ["green-deep", palette.greenDeep],
  ["mist", palette.mist],
  ["star", palette.star],
  ["rival", palette.rival],
  ["rival-soft", palette.rivalSoft],
  ["fog-near", palette.fogNear],
  ["fog-mid", palette.fogMid],
  ["fog-deep", palette.fogDeep],
  ["paper", palette.paper],
];

const LEVEL = { levelStartXp: 6600, levelEndXp: 7800, confirmedXp: 7480 };

export default function ComponentShowcase() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ScreenBackground>
        <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
          <Showcase />
        </SafeAreaView>
      </ScreenBackground>
    </SafeAreaProvider>
  );
}

function Showcase() {
  const [email, setEmail] = useState("traveler@example.com");
  const [password, setPassword] = useState("trailkeeper");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [page, setPage] = useState(1);
  const passwordOk = password.length >= 8;

  return (
    <ScrollView
      testID="ui-showcase"
      contentContainerStyle={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
    >
      <LargeTitleHeader
        title="Wayborn UI"
        subtitle="Development showcase · sample values are illustrative"
      />

      <Section title="Colour tokens" source="design/tokens.json">
        <View style={styles.swatches}>
          {SWATCHES.map(([name, hex]) => (
            <View key={name} style={styles.swatch}>
              <View style={[styles.swatchColor, { backgroundColor: hex }]} />
              <AppText variant="caption" tone="textSecondary" chrome>
                {name}
              </AppText>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Typography" source="Pixelify Sans 600 · Nunito 400–800">
        {TYPE_SAMPLES.map(([variant, sample]) => (
          <View key={variant} style={styles.typeRow}>
            <AppText variant="caption" tone="textTertiary" chrome>
              {`${variant} · ${typography[variant].fontSize}`}
            </AppText>
            <AppText variant={variant}>{sample}</AppText>
          </View>
        ))}
      </Section>

      <Section title="Buttons" source="Native / Primary · Secondary button">
        <Button label="Start adventure" icon="play" onPress={note} />
        <Button
          label="Finish adventure"
          icon="flag"
          variant="secondary"
          onPress={note}
        />
        <Button
          label="Discard adventure…"
          icon="trash"
          variant="destructive"
          onPress={note}
        />
        <Button
          label="Create account"
          icon="arrowRight"
          loading={loading}
          onPress={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1500);
          }}
        />
        <Button label="Disabled primary" icon="play" disabled onPress={note} />
        <GoogleButton label="Continue with Google" onPress={note} />
        <OrDivider />
        <View style={styles.rowCenter}>
          <AppText variant="body" tone="textSecondary">
            Already a traveler?
          </AppText>
          <TextLink label="Sign in" onPress={note} />
        </View>
        <TextLink label="Sign out" tone="textDanger" onPress={note} />
      </Section>

      <Section title="Glass round buttons" source="Native / Glass round button">
        <View style={styles.row}>
          <GlassRoundButton
            icon="back"
            accessibilityLabel="Back"
            onPress={note}
          />
          <GlassRoundButton
            icon="locate"
            accessibilityLabel="Center on my position"
            onPress={note}
          />
          <GlassRoundButton
            icon="pause"
            accessibilityLabel="Pause adventure"
            onPress={note}
          />
          <GlassRoundButton
            icon="flag"
            accessibilityLabel="Finish adventure"
            onPress={note}
          />
          <GlassRoundButton
            icon="close"
            accessibilityLabel="Close"
            disabled
            onPress={note}
          />
        </View>
      </Section>

      <Section title="Chips" source="Native / Chip · glass · gold">
        <Chip
          label="Walk · 18:42 active · 2.31 km"
          icon="walk"
          surface="glass"
        />
        <Chip
          label="Walk · 18:42 active · 2.31 km"
          icon="walk"
          surface="outline"
        />
        <Chip label="Chip label" icon="flag" surface="gold" />
        <Chip
          label="Tappable chip"
          icon="compass"
          onPress={() => haptics.selection()}
        />
      </Section>

      <Section title="Sync status" source="M2 / Sync status (9 states)">
        {SYNC_SAMPLES.map(([state, label]) => (
          <SyncStatusChip key={state} state={state} label={label} />
        ))}
        <SyncStatusChip
          state="waiting"
          label="Saved on this device · waiting to sync"
          surface="gold"
        />
      </Section>

      <Section title="GPS status" source="M2 / GPS status (6 states)">
        {GPS_SAMPLES.map(([state, label]) => (
          <GpsStatusChip key={state} state={state} label={label} />
        ))}
      </Section>

      <Section title="Text fields" source="Native / Text field">
        <TextField
          label="Email"
          leadingIcon="mail"
          value={email}
          onChangeText={setEmail}
          valid={/^\S+@\S+\.\S+$/.test(email)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          label="Password"
          leadingIcon="lock"
          secure
          value={password}
          onChangeText={setPassword}
          textContentType="newPassword"
          helper={{
            text: "Use 8 or more characters",
            tone: passwordOk ? "success" : "info",
          }}
        />
        <TextField
          label="Code"
          value={code}
          onChangeText={setCode}
          placeholder="6-digit code"
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          maxLength={6}
          helper={{
            text: "That code is wrong or expired. Request a new one.",
            tone: "error",
          }}
        />
        <TextField
          label="Read-only"
          value="traveler@example.com"
          editable={false}
          leadingIcon="mail"
        />
      </Section>

      <Section title="Headers and lists" source="SET-01 · M2-09">
        <View style={styles.bleed}>
          <NavHeader title="Settings" onBack={note} />
        </View>
        <SectionHeader title="Today" />
        <SectionLabel title="Play" />
        <ListGroup>
          <ListRow
            label="Specialization"
            value="Walker"
            icon="walk"
            iconFill={color.tileGreen}
            onPress={note}
          />
          <ListRow
            label="Map & display"
            value="Pixel"
            icon="map"
            iconFill={color.tileBlue}
            onPress={note}
          />
        </ListGroup>
        <SectionLabel title="Support" />
        <ListGroup>
          <ListRow
            label="Location"
            value="While using"
            icon="location"
            iconFill={color.tileBlue}
            onPress={note}
          />
          <ListRow label="Help and safety" icon="info" onPress={note} />
          <ListRow label="Version" value="1.0" />
        </ListGroup>
      </Section>

      <Section
        title="Progress"
        source="Player chip · completion sheet · onboarding"
      >
        <AppText variant="caption" tone="textSecondary">
          Confirmed XP only
        </AppText>
        <XpBar
          {...LEVEL}
          accessibilityLabel="Level 12, 7,480 of 7,800 XP confirmed"
        />
        <AppText variant="caption" tone="textSecondary">
          Confirmed plus a separate ≈ +60 XP estimate (dashed, never merged)
        </AppText>
        <XpBar
          {...LEVEL}
          estimatedXp={60}
          accessibilityLabel="Level 12, 7,480 of 7,800 XP confirmed, about 60 XP pending"
        />
        <View style={styles.rowBetween}>
          <StepProgress total={3} current={page} />
          <PageDots total={3} current={page} />
          <Button
            label="Next"
            variant="secondary"
            style={styles.smallButton}
            onPress={() => {
              haptics.selection();
              setPage((p) => (p % 3) + 1);
            }}
          />
        </View>
        <View style={styles.row}>
          <Stat value="2.31 km" label="Distance" />
          <Stat value="18:42" label="Active" />
          <Stat value="6" label="Places" />
        </View>
      </Section>

      <Section
        title="Avatar"
        source="Player chip · Avatar / Equipped identity · World presence"
      >
        <PlayerChip level={12} {...LEVEL} />
        <View style={styles.rowBottom}>
          <AvatarPortrait size={40} />
          <AvatarPortrait size={60} />
          <AvatarWorldPresence />
          <AvatarWorldPresence scale={2} />
          <AvatarIdentity width={96} height={135} />
        </View>
      </Section>

      <Section title="Map notices" source="M2 / Map notice (8 kinds)">
        {NOTICE_SAMPLES.map(([kind, title, body, action]) => (
          <MapNotice
            key={kind}
            kind={kind}
            title={title}
            body={body}
            action={action ? { label: action, onPress: note } : undefined}
          />
        ))}
      </Section>

      <Section
        title="Active adventure banner"
        source="M2 / Active adventure banner"
      >
        <ActiveAdventureBanner
          state="recording"
          title="Recording · Walk"
          detail="18:42 · 2.31 km"
          onOpenMap={note}
        />
        <ActiveAdventureBanner
          state="paused"
          title="Paused · Walk"
          detail="18:42 · 2.31 km"
          onOpenMap={note}
        />
        <ActiveAdventureBanner
          state="attention"
          title="Recording · weak GPS"
          detail="18:42 · 2.31 km"
          onOpenMap={note}
        />
      </Section>

      <Section title="Adventure cards" source="M2 / Adventure card">
        <AdventureCard
          title="Walk · Today, 18:20"
          xp="≈ +60 XP"
          xpState="estimate"
          stats={[
            { icon: "route", label: "2.31 km" },
            { icon: "timer", label: "18:42 active" },
            { icon: "place", label: "≈ 6 places · 1.3 ha" },
          ]}
          sync={{
            state: "waiting",
            label: "Saved on this device · waiting to sync",
          }}
          onPress={note}
        />
        <AdventureCard
          title="Walk · Sun 6 Dec, 17:10"
          xp="+50 XP"
          xpState="confirmed"
          stats={[
            { icon: "route", label: "2.31 km" },
            { icon: "timer", label: "18:42 active" },
            { icon: "place", label: "5 places · 1.1 ha" },
          ]}
          sync={{
            state: "confirmed",
            label: "Confirmed · 5 new places · +50 XP",
          }}
          onPress={note}
        />
        <AdventureCard
          title="Walk · Sat 5 Dec, 16:02"
          xp="0 XP"
          xpState="none"
          stats={[
            { icon: "route", label: "3.40 km" },
            { icon: "timer", label: "41:05 active" },
            { icon: "place", label: "No places added" },
          ]}
          sync={{
            state: "rejected",
            label: "Not accepted · still on this device",
          }}
          onPress={note}
        />
      </Section>

      <Section
        title="Sheets and panels"
        source="M2-06 sheet · M2-14 floating panel"
      >
        <FloatingPanel>
          <AppText variant="title">Adventure interrupted</AppText>
          <AppText variant="body" tone="textSecondary">
            Floating panel above the tab bar. The map and tabs stay usable.
          </AppText>
          <Button label="Finish and save" icon="flag" onPress={note} />
          <Button
            label="Discard adventure…"
            icon="trash"
            variant="destructive"
            onPress={note}
          />
        </FloatingPanel>
        <Button
          label="Open sheet preview"
          variant="secondary"
          onPress={() => setSheetOpen(true)}
        />
      </Section>

      <Section title="Haptics" source="DESIGN_GUIDELINES §2 (device only)">
        <View style={styles.row}>
          <Chip label="Selection" onPress={() => haptics.selection()} />
          <Chip label="Light impact" onPress={() => haptics.primaryAction()} />
        </View>
        <View style={styles.row}>
          <Chip label="Success" onPress={() => haptics.confirmed()} />
          <Chip label="Error" onPress={() => haptics.failure()} />
        </View>
      </Section>

      <Section title="Native alert" source="M2-05 finish confirmation pattern">
        <Button
          label="Show system alert"
          variant="secondary"
          onPress={() =>
            Alert.alert(
              "Finish this adventure?",
              "Your adventure is saved on this device first.",
              [
                { text: "Keep going", style: "cancel" },
                {
                  text: "Finish adventure",
                  onPress: () => haptics.primaryAction(),
                },
              ],
            )
          }
        />
      </Section>

      <Section title="World Map chrome" source="M2-03, M2-04, M2-14 (page 04b)">
        <MapHud
          distance="2.31 km"
          activeTime="18:42"
          status="walk"
          statusLabel="Walk"
        />
        <MapHud
          distance="2.31 km"
          activeTime="18:42"
          status="paused"
          statusLabel="Paused"
        />
        <MapHud
          distance="2.31 km"
          activeTime="18:42"
          status="stopped"
          statusLabel="Stopped"
        />
        <DiscoveryEstimateChip label="6 new places · ≈ +60 XP · pending" />
        <AdventurePanel
          title="Adventure paused"
          subtitle="Recording is stopped. Your trail is safe on this device."
          stats={[
            { value: "2.31 km", label: "Distance" },
            { value: "18:42", label: "Active time" },
            { value: "2:18", label: "Paused, not counted", muted: true },
          ]}
          info={{
            icon: "shieldCheck",
            text: "Pausing breaks your trail. The gap never adds distance, discovery or area.",
          }}
        >
          <Button label="Resume" icon="play" onPress={() => undefined} />
          <Button
            variant="secondary"
            label="Finish adventure"
            icon="flag"
            onPress={() => undefined}
          />
        </AdventurePanel>
        <AdventurePanel
          title="Adventure interrupted"
          subtitle="From 18:20. Wayborn closed while it was recording."
          stats={[
            { value: "2.31 km", label: "Distance" },
            { value: "18:42", label: "Active time" },
            { value: "6", label: "New places (≈)", muted: true },
          ]}
          info={{
            icon: "shieldCheck",
            text: "Saved up to the last accepted point. The time away adds no distance, places or active time.",
          }}
        >
          <Button
            label="Finish and save"
            icon="flag"
            onPress={() => undefined}
          />
          <Button
            variant="destructive"
            label="Discard adventure…"
            icon="trash"
            onPress={() => undefined}
          />
        </AdventurePanel>
      </Section>

      <Section
        title="Adventure results"
        source="M2-06, M2-07, M2-08, M2-10 (illustrative values)"
      >
        {sampleResults.map(([name, model]) => (
          <View key={name} style={{ marginHorizontal: -layout.screenMargin }}>
            <AdventureResultView
              key={name}
              inline
              model={model}
              meters={2310}
              seconds={1122}
              startedAt={new Date(2026, 11, 8, 18, 20).getTime()}
              bottomInset={0}
              onClose={() => undefined}
              onRetry={() => undefined}
              retrying={false}
              onDiscard={() => undefined}
              discardDisabled={false}
            />
          </View>
        ))}
      </Section>

      <Section title="Profile" source="PRF-01, M2 coin-free (illustrative values)">
        {sampleProfiles.map(([name, model]) => (
          <View key={name} testID={`showcase-profile-${name}`} style={styles.profileSample}>
            <LargeTitleHeader
              title="Profile"
              accessory={<GlassRoundButton icon="settings" accessibilityLabel="Settings" onPress={() => undefined} />}
            />
            <View style={styles.profileBody}>
              <ProgressBlock model={model} onPending={() => undefined} onRetry={() => undefined} />
            </View>
          </View>
        ))}
      </Section>

      <Section title="Sign out" source="SET-08 (illustrative values)">
        {sampleSignOut.map(([name, model]) => (
          <View key={name} testID={`showcase-sign-out-${name}`} style={{ marginHorizontal: -layout.screenMargin }}>
            <SignOutSheetView
              inline
              model={model}
              email="traveler@example.com"
              busy={null}
              error=""
              afterSync={null}
              bottomInset={0}
              onCancel={() => undefined}
              onGoToMap={() => undefined}
              onSync={() => undefined}
              onSignOut={() => undefined}
            />
          </View>
        ))}
      </Section>

      <SheetPreview open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </ScrollView>
  );
}

const sampleTime = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const sampleBase = { available: true, online: true, formatTime: sampleTime };
const sampleResults = [
  [
    "pending",
    resultModel({
      ...sampleBase,
      entry: { state: { state: "pending" } },
      estimatedPlaces: 6,
      progress: { xp: 7480, level: 12 },
    }),
  ],
  [
    "confirmed",
    resultModel({
      ...sampleBase,
      entry: { state: { state: "confirmed", cursor: 1 } },
      result: {
        newCellCount: 5,
        revisitedCellCount: 1,
        xpAwarded: 50,
        finalizedAt: new Date(2026, 11, 8, 18, 47).getTime(),
      } as ExpeditionResult,
      estimatedPlaces: null,
      progress: { xp: 7530, level: 12 },
    }),
  ],
  [
    "rejected",
    resultModel({
      ...sampleBase,
      entry: { state: { state: "rejected", code: "unsupported_region" } },
      estimatedPlaces: 6,
      progress: { xp: 0, level: 1 },
    }),
  ],
  [
    "clock",
    resultModel({
      ...sampleBase,
      entry: {
        state: {
          state: "held",
          code: "clock_ahead",
          nextAttemptAt: new Date(2026, 11, 8, 7, 55).getTime(),
        },
      },
      estimatedPlaces: 4,
      progress: { xp: 0, level: 1 },
    }),
  ],
] as const;

const sampleProgress = {
  status: "ready" as const,
  progress: { cursor: 40, xp: 7480, level: 12, discoveredCells: 58 },
  results: Object.fromEntries(
    Array.from({ length: 18 }, (_, i) => [`sample-${i}`, { distanceM: 2340 } as ExpeditionResult]),
  ),
  entries: [{ id: "waiting", finishedAt: 0, attempts: 0, state: { state: "pending" as const } }],
  confirmed: new Set<string>(),
  waitingCells: new Set(["a", "b", "c", "d", "e", "f"]),
  discoveryIncomplete: false,
  sync: { availability: "available" as const, downloaded: true },
  online: true,
};
const sampleProfiles = [
  ["ready", profileModel(sampleProgress)],
  ["loading", profileModel({ ...sampleProgress, progress: { cursor: 0, xp: 0, level: 1, discoveredCells: 0 }, results: {}, sync: { availability: "available", downloaded: false } })],
  ["failed", profileModel({ ...sampleProgress, status: "failed" })],
] as const;
const signOutBase = {
  status: "ready" as const,
  entries: [
    { id: "a", finishedAt: 0, attempts: 0, state: { state: "pending" as const } },
    { id: "b", finishedAt: 0, attempts: 1, state: { state: "held" as const, code: "server_error" as const, nextAttemptAt: 0 } },
  ],
  drafts: [],
  phase: "idle" as const,
  sessionAdventures: 0,
  syncAvailable: true,
  online: true,
};
const sampleSignOut = [
  ["unsynced", signOutModel({ ...signOutBase, drafts: [{ id: "c" }] })],
  ["recovery", signOutModel({ ...signOutBase, entries: [], drafts: [{ id: "c" }] })],
  ["offline", signOutModel({ ...signOutBase, online: false })],
  ["clear", signOutModel({ ...signOutBase, entries: [] })],
  ["adventure", signOutModel({ ...signOutBase, phase: "active" })],
] as const;

function Section({
  title,
  source,
  children,
}: {
  title: string;
  source: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <AppText
          variant="overline"
          tone="textTertiary"
          accessibilityRole="header"
        >
          {title}
        </AppText>
        <AppText variant="caption" tone="textTertiary">
          {source}
        </AppText>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

/**
 * Approximates the M2-06 completion sheet with a transparent modal. Real sheets will
 * be native form sheets with detents once native navigation lands (plan step 3).
 */
function SheetPreview({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <SheetSurface title="Adventure complete" style={styles.sheet}>
          <Chip
            label="Walk · 18:42 active · 2.31 km"
            icon="walk"
            surface="outline"
          />
          <SyncStatusChip
            state="waiting"
            label="Saved on this device · waiting to sync"
            surface="gold"
          />
          <RaisedSurface style={styles.reward}>
            <IconTile icon="compass" />
            <View style={{ flex: 1 }}>
              <AppText variant="noticeTitle">1.3 ha newly discovered</AppText>
              <AppText variant="caption" tone="textSecondary">
                6 places · pending · estimate
              </AppText>
            </View>
            <AppText variant="rewardValue" tone="textAccent">
              ≈ +60 XP
            </AppText>
          </RaisedSurface>
          <View style={styles.rowBetween}>
            <AppText variant="overline" tone="textSecondary">
              Total · estimate (≈)
            </AppText>
            <AppText variant="totalReward" tone="textAccent">
              +60 XP
            </AppText>
          </View>
          <XpBar
            {...LEVEL}
            estimatedXp={60}
            accessibilityLabel="Level 12, 7,480 of 7,800 XP confirmed, about 60 XP pending"
          />
          <View style={styles.rowBetween}>
            <AppText variant="captionStrong" tone="textSecondary">
              Level 12 · 7,480 / 7,800 XP confirmed
            </AppText>
            <AppText variant="caption" tone="textSecondary">
              estimate not added yet
            </AppText>
          </View>
          <Button label="Done" icon="check" onPress={onClose} />
        </SheetSurface>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingTop: 16, paddingBottom: 64, gap: 32 },
  section: { gap: 12, paddingHorizontal: layout.screenMargin },
  profileSample: { marginHorizontal: -layout.screenMargin, paddingVertical: 24, gap: 20, backgroundColor: color.background },
  profileBody: { paddingHorizontal: layout.screenMargin, gap: 12 },
  sectionHead: { gap: 2 },
  sectionBody: { gap: 12 },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  swatch: { width: 72, gap: 4 },
  swatchColor: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: color.strokeGlass,
  },
  typeRow: { gap: 2 },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    alignItems: "center",
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowBottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 16,
    flexWrap: "wrap",
  },
  smallButton: { alignSelf: "auto", minHeight: 44, paddingHorizontal: 16 },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: palette.inkScrimSoft,
  },
  sheet: { paddingBottom: 40 },
  // Headers own the screen margin; undo the section padding.
  bleed: { marginHorizontal: -layout.screenMargin },
  reward: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    borderRadius: 24,
  },
});
