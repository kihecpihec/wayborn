// Settings (plan step 9): the working subset of page 11. SET-01 Settings, SET-02 Account,
// SET-06 Privacy (location only), SET-04 Map & display (style only) and an undesigned Map data
// and licences page, plus Specialization (M3). Items of later milestones (notifications, sharing, blocked
// players, territory filters, devices, deletion) are not shown (NAV-08).
import { faceSprite } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import React, { useCallback } from "react";
import { Linking, Platform, StyleSheet, Switch, View } from "react-native";
import Constants from "expo-constants";
import { useFocusEffect, useRouter } from "expo-router";
import { useLoad, useSocial } from "../social/SocialProvider";
import { PushedScreen } from "../navigation/TabScreen";
import {
  AppText,
  IdentityCard,
  ListFootnote,
  ListGroup,
  ListRow,
  MapStyleOption,
  SectionLabel,
  TextLink,
  color,
  haptics,
} from "../ui";
import { describeLocationAccess, methodSummary } from "./accountIdentity";
import { useMapStyle } from "./MapStyle";
import { useAccountIdentity } from "./useAccountIdentity";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useLocationAccess } from "./useLocationAccess";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { SPECIALIZATIONS, defaultModeFor, modeLabel, specializationLabel, type Specialization } from "../activityMode";

const version = Constants.expoConfig?.version ?? null;

/** Grouped-list label with the SET-01 spacing above it. */
function Label({ title }: { title: string }) {
  return (
    <View style={styles.label}>
      <SectionLabel title={title} />
    </View>
  );
}

function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.navigate("/profile"));
}

function SignOutLink() {
  const router = useRouter();
  return (
    <View style={styles.signOut}>
      <TextLink label="Sign out" tone="textDanger" testID="settings-sign-out" onPress={() => router.push("/sign-out")} />
    </View>
  );
}

export function SettingsScreen() {
  const router = useRouter();
  const back = useBack();
  const identity = useAccountIdentity();
  const location = describeLocationAccess(useLocationAccess());
  const { style } = useMapStyle();
  const { specialization } = useSpecialization();
  const social = useSocial();
  const portrait = faceSprite(useEconomy().look);
  // The default audience for new adventures, refreshed whenever this screen is shown again.
  const prefs = useLoad(() => social.api.sharingPrefs(), "settings-sharing");
  const sharing = prefs.data ? (prefs.data.audience === "friends" ? "Friends" : "Private") : undefined;
  useFocusEffect(useCallback(() => void prefs.reload(), [prefs.reload])); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (path: "/profile/account" | "/profile/specialization" | "/profile/location" | "/profile/map-display" | "/profile/about" | "/profile/notifications" | "/profile/blocked" | "/profile/sharing") => () => {
    haptics.selection();
    router.push(path);
  };
  return (
    <PushedScreen title="Settings" testID="settings-screen" onBack={back}>
      <IdentityCard
        portrait={portrait}
        testID="settings-account"
        title={identity?.email ?? "Your account"}
        detail={identity ? methodSummary(identity.methods) : "Signed in"}
        onPress={open("/profile/account")}
      />
      <Label title="Play" />
      <ListGroup>
        <ListRow
          testID="settings-specialization"
          icon={defaultModeFor(specialization)}
          iconFill={color.tileGreen}
          label="Specialization"
          value={specializationLabel(specialization)}
          onPress={open("/profile/specialization")}
        />
        <ListRow icon="map" iconFill={color.tileBlue} label="Map & display" value={style === "pixel" ? "Pixel" : "Standard"} onPress={open("/profile/map-display")} />
      </ListGroup>
      <Label title="Social" />
      <ListGroup>
        <ListRow testID="settings-sharing" icon="friends" iconFill={color.tileGreen} label="Activity sharing" value={sharing} onPress={open("/profile/sharing")} />
        <ListRow testID="settings-notifications" icon="bell" iconFill={color.tileRed} label="Notifications" onPress={open("/profile/notifications")} />
        <ListRow testID="settings-blocked" icon="block" iconFill={color.tileNeutral} label="Blocked players" onPress={open("/profile/blocked")} />
      </ListGroup>
      <Label title="Privacy" />
      <ListGroup>
        <ListRow icon="location" iconFill={color.tileBlue} label="Location" value={location.value} onPress={open("/profile/location")} />
      </ListGroup>
      <Label title="About" />
      <ListGroup>
        <ListRow icon="info" iconFill={color.tileNeutral} label="Map data and licences" onPress={open("/profile/about")} />
      </ListGroup>
      <SignOutLink />
      {version && (
        <AppText variant="caption" tone="textTertiary" align="center" testID="app-version">
          {`Version ${version}`}
        </AppText>
      )}
    </PushedScreen>
  );
}

export function AccountScreen() {
  const back = useBack();
  const router = useRouter();
  const identity = useAccountIdentity();
  const methods = identity?.methods;
  const { displayName } = useTerritoryProfile();
  return (
    <PushedScreen title="Account" testID="account-screen" onBack={back}>
      <Label title="Identity" />
      <ListGroup>
        <ListRow icon="mail" iconFill={color.tileNeutral} label="Email" value={identity?.email ?? "…"} testID="account-email" />
      </ListGroup>
      <ListFootnote text="Your email is private. It is never shown to other players." />
      <Label title="On the map" />
      <ListGroup>
        <ListRow icon="flag" iconFill={color.tileGreen} label="Username" value={displayName === undefined ? "…" : (displayName ?? "Not set")} onPress={() => router.push("/username")} testID="account-username" />
      </ListGroup>
      <ListFootnote text="Shown on your territory to players who have revealed it." />
      <Label title="Sign-in methods" />
      <ListGroup>
        <ListRow icon="person" iconFill={color.tileNeutral} label="Google" value={methods ? (methods.google ? "Connected" : "Not connected") : "…"} testID="account-google" />
        <ListRow icon="lock" iconFill={color.tileNeutral} label="Email and password" value={methods ? (methods.password ? "Set" : "Not set") : "…"} testID="account-password" />
      </ListGroup>
      <ListFootnote text="Google links automatically by verified email." />
      <Label title="Your data" />
      <ListGroup>
        <ListRow label="Sign out" destructive chevron={false} onPress={() => router.push("/sign-out")} testID="account-sign-out" />
      </ListGroup>
    </PushedScreen>
  );
}

export function LocationScreen() {
  const back = useBack();
  const access = useLocationAccess();
  const shown = describeLocationAccess(access);
  // The browser manages its own permission; phones open the app's page in system Settings.
  const canOpenSettings = Platform.OS !== "web";
  return (
    <PushedScreen title="Privacy" testID="location-screen" onBack={back}>
      <Label title="Location" />
      <ListGroup>
        <View style={styles.locationCard} accessible={false}>
          <View style={styles.locationHead}>
            <AppText variant="rowLabel" style={styles.grow}>
              Location access
            </AppText>
            <AppText variant="rowValue" tone={shown.tone} testID="location-status">
              {shown.value}
            </AppText>
          </View>
          <AppText variant="body" tone="textSecondary">
            Shows you on the map while open. Records routes only during adventures.
          </AppText>
          {access.state === "granted" && !access.precise && (
            <AppText variant="body" tone="textDanger">
              Turn on Precise Location to record routes.
            </AppText>
          )}
          {access.state === "undetermined" && (
            <AppText variant="body" tone="textSecondary">
              Asked when you first start or recenter.
            </AppText>
          )}
          {canOpenSettings ? (
            <TextLink label="Change in system Settings" testID="open-system-settings" onPress={() => void Linking.openSettings()} />
          ) : (
            <AppText variant="body" tone="textTertiary">
              Your browser manages location access for this page.
            </AppText>
          )}
        </View>
      </ListGroup>
      <ListFootnote text="Adventures keep recording with the screen locked. The idle map position is never recorded." />
      <ListFootnote text="Your adventures, routes and discoveries are private to your account." />
    </PushedScreen>
  );
}

/** SPECIALIZATION: a free, changeable preference that only preselects the next adventure's mode. */
export function SpecializationScreen() {
  const back = useBack();
  const { specialization, setSpecialization } = useSpecialization();
  const choose = (next: Specialization) => () => {
    if (next !== specialization) haptics.selection();
    setSpecialization(next);
  };
  return (
    <PushedScreen title="Specialization" testID="specialization-screen" onBack={back}>
      <Label title="How you like to move" />
      <ListGroup>
        {SPECIALIZATIONS.map((option) => (
          <ListRow
            key={option}
            testID={`specialization-${option}`}
            icon={defaultModeFor(option)}
            iconFill={color.tileGreen}
            label={specializationLabel(option)}
            value={option === specialization ? "Selected" : `Default: ${modeLabel(defaultModeFor(option))}`}
            valueTone={option === specialization ? "textSuccess" : "textSecondary"}
            accessibilityLabel={`${specializationLabel(option)}, default activity ${modeLabel(defaultModeFor(option))}${option === specialization ? ", selected" : ""}`}
            onPress={choose(option)}
            chevron={false}
          />
        ))}
      </ListGroup>
      <ListFootnote text="Change it any time. It sets your default activity only: you can still choose Walk, Run or Cycle before every adventure, and rewards, limits and progress stay the same." />
    </PushedScreen>
  );
}

export function MapDisplayScreen() {
  const back = useBack();
  const { style, setStyle, guildLayer, setGuildLayer } = useMapStyle();
  const choose = (next: "pixel" | "standard") => () => {
    if (next !== style) haptics.selection();
    setStyle(next);
  };
  return (
    <PushedScreen title="Map & display" testID="map-display-screen" onBack={back}>
      <Label title="Map style" />
      <View style={styles.styles} accessibilityRole="radiogroup">
        <MapStyleOption kind="pixel" label="Pixel" selected={style === "pixel"} onPress={choose("pixel")} />
        <MapStyleOption kind="standard" label="Standard" selected={style === "standard"} onPress={choose("standard")} />
      </View>
      <ListFootnote text="Both styles keep map attribution and never change your position or rewards. Standard preview is illustrative." />
      <Label title="Territory" />
      <ListGroup>
        <View>
          <ListRow label="Guild territory" icon="shield" iconFill={color.tileBlue} chevron={false} accessibilityLabel={`Guild territory, ${guildLayer ? "on" : "off"}`} />
          <View style={{ position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" }}>
            <Switch testID="pref-guild-layer" value={guildLayer} onValueChange={(on) => { haptics.selection(); setGuildLayer(on); }} trackColor={{ false: color.surfaceRaised, true: color.success }} accessibilityLabel="Guild territory" />
          </View>
        </View>
      </ListGroup>
      <ListFootnote text="Draws your guild's ground in the guild colour on the map. Owners keep their names and portraits. It only shows ground you have already revealed." />
    </PushedScreen>
  );
}

const links = {
  osm: "https://www.openstreetmap.org/copyright",
  openFreeMap: "https://openfreemap.org/",
  openMapTiles: "https://openmaptiles.org/",
} as const;

export function AboutScreen() {
  const back = useBack();
  const open = (url: string) => () => void Linking.openURL(url);
  return (
    <PushedScreen title="Map data" testID="about-screen" onBack={back}>
      <Label title="Map data" />
      <ListGroup>
        <ListRow label="OpenStreetMap contributors" value="ODbL" onPress={open(links.osm)} accessibilityHint="Opens the copyright page in your browser" />
        <ListRow label="OpenFreeMap" value="Tiles" onPress={open(links.openFreeMap)} accessibilityHint="Opens in your browser" />
        <ListRow label="OpenMapTiles" value="Schema" onPress={open(links.openMapTiles)} accessibilityHint="Opens in your browser" />
      </ListGroup>
      <ListFootnote text="Map data © OpenStreetMap contributors, available under the Open Database License. The pixel map is drawn on this device from OpenFreeMap vector tiles and OpenStreetMap details; the standard map uses OpenStreetMap tiles. Attribution stays on the map in both styles." />
      <Label title="Licences" />
      <ListGroup>
        <ListRow label="Leaflet" value="BSD-2-Clause" />
        <ListRow label="H3" value="Apache-2.0" />
        <ListRow label="Pixelify Sans" value="OFL-1.1" />
        <ListRow label="Nunito" value="OFL-1.1" />
        <ListRow label="React Native and Expo" value="MIT" />
        <ListRow label="Supabase client" value="MIT" />
      </ListGroup>
      {version && <ListFootnote text={`Wayborn version ${version}`} />}
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  signOut: { alignItems: "center", marginTop: 14 },
  label: { marginTop: 8 },
  grow: { flex: 1 },
  locationCard: { padding: 16, gap: 8 },
  locationHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  styles: { flexDirection: "row", gap: 10 },
});
