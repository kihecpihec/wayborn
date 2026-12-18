// Profile settings and its pages (design/simplicity 37, 38 and 40): flat rows, one rule between groups.
import React, { useCallback } from "react";
import { useStandingsSummary } from "../scoreboard/StandingsScreens";
import { Linking, Platform, StyleSheet, Switch, View } from "react-native";
import Constants from "expo-constants";
import { useFocusEffect, useRouter } from "expo-router";
import { useSocial } from "../social/SocialProvider";
import { PushedScreen } from "../navigation/TabScreen";
import {
  AppText,
  BlockHead,
  Button,
  FlatRow,
  ListFootnote,
  ListGroup,
  ListRow,
  MapStyleOption,
  PairRow,
  Rule,
  SectionLabel,
  color,
  haptics,
} from "../ui";
import { describeLocationAccess } from "./accountIdentity";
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

export function SettingsScreen() {
  const router = useRouter();
  const back = useBack();
  const location = describeLocationAccess(useLocationAccess());
  const { style } = useMapStyle();
  const { specialization } = useSpecialization();
  const { api } = useSocial();
  const { displayName } = useTerritoryProfile();
  const [sharing, setSharing] = React.useState<string>();
  const standings = useStandingsSummary();
  useFocusEffect(useCallback(() => {
    let live = true;
    void api.sharingPrefs().then(prefs => {
      if (live && prefs) setSharing(prefs.audience === "friends" ? "Friends" : "Private");
    });
    return () => {
      live = false;
      setSharing(undefined);
    };
  }, [api]));
  const open = (path: "/profile/account" | "/profile/specialization" | "/profile/location" | "/profile/map-display" | "/profile/about" | "/profile/notifications" | "/profile/blocked" | "/profile/sharing" | "/profile/standings") => () =>
    router.push(path);
  return (
    <PushedScreen title="Settings" testID="settings-screen" onBack={back}>
      <View>
        <FlatRow testID="settings-account" icon="person" title="Account" value={displayName ?? undefined} height={66} onPress={open("/profile/account")} />
        <Rule style={styles.rule} />
        <FlatRow testID="settings-specialization" icon={defaultModeFor(specialization)} title="Specialization" value={specializationLabel(specialization)} height={66} onPress={open("/profile/specialization")} />
        <FlatRow icon="map" title="Map & display" value={style === "pixel" ? "Pixel" : "Standard"} height={66} onPress={open("/profile/map-display")} />
        <Rule style={styles.rule} />
        <FlatRow testID="settings-sharing" icon="friends" title="Activity sharing" value={sharing} height={66} onPress={open("/profile/sharing")} />
        <FlatRow testID="settings-standings" icon="stats" title="Standings" value={standings} height={66} onPress={open("/profile/standings")} />
        <FlatRow testID="settings-notifications" icon="bell" title="Notifications" height={66} onPress={open("/profile/notifications")} />
        <FlatRow testID="settings-blocked" icon="block" title="Blocked players" height={66} onPress={open("/profile/blocked")} />
        <FlatRow icon="location" title="Location" value={location.value} height={66} onPress={open("/profile/location")} />
        <Rule style={styles.rule} />
        <FlatRow icon="info" title="Map data and licences" height={66} onPress={open("/profile/about")} />
      </View>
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
      <View>
        <FlatRow testID="account-email" icon="mail" title="Email" detail={identity?.email ? `${identity.email}  ·  Private` : "…"} height={78} />
        <FlatRow testID="account-username" icon="flag" title="Username" detail={displayName === undefined ? "…" : (displayName ?? "Not set")} height={78} onPress={() => router.push("/username")} />
      </View>
      <AppText variant="rowValue" tone="textSecondary">Visible to players who reveal your territory.</AppText>
      <Rule style={styles.accountRule} />
      <BlockHead title="Sign-in methods" />
      <View>
        <PairRow testID="account-google" label="Google" value={methods ? (methods.google ? "Connected" : "Not connected") : "…"} />
        <PairRow testID="account-password" label="Email and password" value={methods ? (methods.password ? "Set" : "Not set") : "…"} />
      </View>
      <AppText variant="rowDetail" tone="textSecondary">Google links by verified email.</AppText>
      <Rule style={styles.exitRule} />
      <View>
        <FlatRow testID="account-sign-out" icon="signOut" title="Sign out" chevron={false} height={71} onPress={() => router.push("/sign-out")} />
        <FlatRow testID="account-delete" icon="trash" title="Delete account" destructive chevron={false} height={71} onPress={() => router.push("/delete-account")} />
      </View>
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
    <PushedScreen title="Location" testID="location-screen" onBack={back}>
      <View style={styles.access}>
        <PairRow label="Access" value={shown.value} valueTestID="location-status"
          valueTone={shown.tone === "textSuccess" ? "textSuccess" : "textSecondary"} />
      </View>
      <AppText variant="paragraph" tone="textSecondary" style={styles.idle}>
        {"Wayborn shows your position while open.\nIt never records your idle position."}
      </AppText>
      {access.state === "granted" && !access.precise && (
        <AppText variant="paragraph" tone="textDanger">
          Turn on Precise Location to record routes.
        </AppText>
      )}
      {access.state === "undetermined" && (
        <AppText variant="paragraph" tone="textSecondary">
          Asked when you first start or recenter.
        </AppText>
      )}
      <View style={styles.block}>
        <BlockHead title="During adventures" />
        <AppText variant="paragraph">{"Recording continues with the screen locked\nor while you use another app."}</AppText>
      </View>
      <Rule style={styles.privacyRule} />
      <AppText variant="paragraph" tone="textSecondary">{"Routes stay private. Activity sharing controls\nwho sees summaries and zone shapes."}</AppText>
      <View style={styles.foot}>
        {canOpenSettings ? (
          <Button variant="secondary" label="Change in system Settings" testID="open-system-settings" onPress={() => void Linking.openSettings()} />
        ) : (
          <AppText variant="body" tone="textTertiary" align="center">
            Your browser manages location access for this page.
          </AppText>
        )}
      </View>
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
            <Switch testID="pref-guild-layer" value={guildLayer} onValueChange={(on) => { haptics.selection(); setGuildLayer(on); }} trackColor={{ false: color.surfaceRaised, true: color.success }} thumbColor={guildLayer ? color.surfaceSheet : undefined}
              {...({ activeThumbColor: color.surfaceSheet } as object)} accessibilityLabel="Guild territory" />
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
      <ListFootnote text="Map data and Slovenian municipality boundaries © OpenStreetMap contributors, available under the Open Database License. Nearby country outlines from Natural Earth. The pixel map is drawn on this device from OpenFreeMap vector tiles and OpenStreetMap details; the standard map uses OpenStreetMap tiles. Attribution stays on the map in both styles." />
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
  label: { marginTop: 8 },
  rule: { marginVertical: 12 },
  accountRule: { marginVertical: 20 },
  exitRule: { marginTop: 32, marginBottom: 11 },
  access: { marginTop: 25 },
  idle: { marginTop: 19 },
  block: { marginTop: 61, gap: 24 },
  privacyRule: { marginTop: 41, marginBottom: 33 },
  foot: { marginTop: "auto", paddingTop: 24 },
  styles: { flexDirection: "row", gap: 10 },
});
