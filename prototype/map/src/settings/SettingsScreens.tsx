// Profile settings (design/places profile 24) and its pages (design/journeys 38, 40, K02, K03, K05).
import React, { useCallback } from "react";
import { DefaultAreaRows, useStandingsSummary } from "../scoreboard/StandingsScreens";
import { Linking, Platform, StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { useFocusEffect, useRouter } from "expo-router";
import { useSocial } from "../social/SocialProvider";
import { PushedScreen } from "../navigation/TabScreen";
import { PlaceRow } from "../places/Camp";
import {
  AppText,
  BlockHead,
  Button,
  ChoiceRows,
  FactRow,
  FlatRow,
  InfoNotice,
  LandscapeHero,
  MapStyleOption,
  SwitchRow,
  color,
  haptics,
} from "../ui";
import { useEconomy } from "../economy/EconomyProvider";
import { Character } from "../avatar/Character";
import { BODY } from "../avatar/person";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { TRAVEL_CHOICES } from "../specialization/choices";
import { describeLocationAccess } from "./accountIdentity";
import audioFiles from "../../assets/audio/manifest.json";
import { useSound } from "../audio/AudioProvider";
import { audioCredits } from "../audio/manifest";
import { switchesLabel } from "../audio/switches";
import { useMapStyle } from "./MapStyle";
import { useAccountIdentity } from "./useAccountIdentity";
import { useTerritoryProfile } from "../territory/TerritoryProfileProvider";
import { useLocationAccess } from "./useLocationAccess";
import { useSpecialization } from "../specialization/SpecializationProvider";
import { defaultModeFor, modeLabel, specializationLabel, type Specialization } from "../activityMode";

const version = Constants.expoConfig?.version ?? null;

function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.navigate("/profile"));
}

export function SettingsScreen() {
  const router = useRouter();
  const back = useBack();
  const location = describeLocationAccess(useLocationAccess());
  const { specialization } = useSpecialization();
  const { api } = useSocial();
  const { displayName } = useTerritoryProfile();
  const [sharing, setSharing] = React.useState<string>();
  const standings = useStandingsSummary();
  const sound = useSound();
  useFocusEffect(useCallback(() => {
    let live = true;
    void api.sharingPrefs().then(prefs => {
      if (live && prefs) setSharing(prefs.audience === "everyone" ? "Everyone" : prefs.audience === "friends" ? "Friends" : "Private");
    });
    return () => {
      live = false;
      setSharing(undefined);
    };
  }, [api]));
  const open = (path: "/profile/account" | "/profile/specialization" | "/profile/location" | "/profile/map-display" | "/profile/sound" | "/profile/about" | "/profile/notifications" | "/profile/blocked" | "/profile/sharing" | "/profile/standings") => () =>
    router.push(path);
  return (
    <PushedScreen place="camp" title="Settings" testID="settings-screen" onBack={back}>
      {/* design/places profile 24: rows of 68 pt from 112, on the camp's ground alone. Sound is design/sound-and-motion A1. */}
      <View style={styles.list}>
        <PlaceRow testID="settings-account" icon="person" title="Account" value={displayName ?? undefined} height={68} onPress={open("/profile/account")} />
        <PlaceRow testID="settings-specialization" icon="compass" title="Specialization" value={specializationLabel(specialization)} height={68} onPress={open("/profile/specialization")} />
        <PlaceRow icon="map" title="Map & display" height={68} onPress={open("/profile/map-display")} />
        <PlaceRow testID="settings-sound" icon="sound" title="Sound" value={switchesLabel(sound)} height={68} onPress={open("/profile/sound")} />
        <PlaceRow testID="settings-sharing" icon="friends" title="Activity sharing" value={sharing} height={68} onPress={open("/profile/sharing")} />
        <PlaceRow testID="settings-standings" icon="trophy" title="Scoreboard" value={standings} height={68} onPress={open("/profile/standings")} />
        <PlaceRow testID="settings-notifications" icon="bell" title="Notifications" height={68} onPress={open("/profile/notifications")} />
        <PlaceRow testID="settings-blocked" icon="block" title="Blocked players" height={68} onPress={open("/profile/blocked")} />
        <PlaceRow icon="location" title="Location" value={location.value} height={68} onPress={open("/profile/location")} />
        <PlaceRow icon="info" title="Map data and licences" height={68} rule={false} onPress={open("/profile/about")} />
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
    <PushedScreen place="camp" title="Account" testID="account-screen" onBack={back}>
      <View style={styles.accountRows}>
        <FlatRow ruled small testID="account-email" icon="mail" iconSize={24} title="Email" detail={identity?.email ? [identity.email, "Private"] : "…"} height={80} />
        <FlatRow ruled small testID="account-username" icon="person" iconSize={24} title="Username" detail={displayName === undefined ? "…" : (displayName ?? "Not set")} height={72} onPress={() => router.push("/username")} />
      </View>
      <AppText variant="explanation" tone="textSecondary" style={styles.nameNote}>Players who reveal your territory see this name.</AppText>
      <View style={styles.signInHead}>
        <BlockHead title="Sign-in methods" />
      </View>
      <View style={styles.methods}>
        <FactRow testID="account-google" label="Google" value={methods ? (methods.google ? "Connected" : "Not connected") : "…"} valueTone={methods?.google ? "textSuccess" : "textPrimary"} />
        <FactRow testID="account-password" label="Email and password" value={methods ? (methods.password ? "Set" : "Not set") : "…"} />
      </View>
      <AppText variant="explanation" tone="textSecondary" style={styles.googleNote}>Google links by verified email.</AppText>
      <View style={styles.exits}>
        <FlatRow ruled small testID="account-sign-out" icon="signOut" iconSize={24} title="Sign out" chevron={false} height={58} onPress={() => router.push("/sign-out")} />
        <View style={styles.delete}>
          <FlatRow ruled small rule={false} testID="account-delete" icon="trash" iconSize={22} title="Delete account" destructive chevron={false} height={59} onPress={() => router.push("/delete-account")} />
        </View>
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
    <PushedScreen place="camp" title="Location" testID="location-screen" onBack={back}>
      <View style={styles.competeHead}>
        <BlockHead title="Where you compete" />
      </View>
      <View style={styles.compete}>
        <DefaultAreaRows />
      </View>
      <View style={styles.accessHead}>
        <BlockHead title="Your location" />
      </View>
      <View style={styles.access}>
        <FactRow label="Access" value={shown.value} valueTestID="location-status"
          valueTone={shown.tone === "textSuccess" ? "textSuccess" : "textSecondary"} />
      </View>
      <View style={styles.idle}>
        <AppText variant="explanation" tone="textSecondary" style={styles.twoLines}>
          Wayborn shows your position while open. It doesn’t record your idle position.
        </AppText>
        {access.state === "granted" && !access.precise && (
          <AppText variant="explanation" tone="textDanger" style={styles.twoLines}>Turn on Precise Location to record routes.</AppText>
        )}
        {access.state === "undetermined" && (
          <AppText variant="explanation" tone="textSecondary" style={styles.twoLines}>Asked when you first start or recenter.</AppText>
        )}
      </View>
      <View style={styles.duringHead}>
        <BlockHead title="During adventures" />
      </View>
      <View style={styles.during}>
        <AppText variant="explanation" tone="textSecondary" style={styles.twoLines}>
          Recording can continue with the screen locked or while you use another app.
        </AppText>
      </View>
      <View style={styles.locationNotice}>
        <InfoNotice icon="shieldCheck" iconColor={color.success} minHeight={90} text="Routes stay private. Activity sharing controls who sees summaries and zone shapes." />
      </View>
      <View style={styles.foot}>
        {canOpenSettings ? (
          <Button variant="secondary" label="Change in system Settings" testID="open-system-settings" onPress={() => void Linking.openSettings()} />
        ) : (
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.browserNote}>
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
  const { look } = useEconomy();
  const options = TRAVEL_CHOICES.map((choice) => ({
    ...choice,
    testID: `specialization-${choice.value}`,
    accessibilityLabel: `${choice.label}, default activity ${modeLabel(defaultModeFor(choice.value))}`,
  }));
  return (
    <PushedScreen place="camp" title="Specialization" testID="specialization-screen" onBack={back}>
      <LandscapeHero source={BACKDROP_STILLS.harvest} height={178} fadeTop={67.6} fadeBottom={89} style={styles.specHero}>
        <Character look={look} cell={98 / BODY.height} style={styles.specMe} />
      </LandscapeHero>
      <View style={styles.specHead}>
        <BlockHead title="How you like to move" />
      </View>
      <View style={styles.specLine}>
        <AppText variant="explanation" tone="textSecondary" style={styles.twoLines}>
          Choose your default mode. Your current adventure and past results stay the same.
        </AppText>
      </View>
      <View style={styles.specRows}>
        <ChoiceRows label="How you like to move" options={options} value={specialization} onChange={(next: Specialization) => setSpecialization(next)} />
      </View>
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
    <PushedScreen place="camp" title="Map & display" testID="map-display-screen" onBack={back}>
      <View style={styles.styleHead}>
        <BlockHead title="Map style" />
      </View>
      <View style={styles.styles} accessibilityRole="radiogroup">
        <MapStyleOption kind="pixel" label="Pixel" selected={style === "pixel"} onPress={choose("pixel")} />
        <MapStyleOption kind="standard" label="Standard" selected={style === "standard"} onPress={choose("standard")} />
      </View>
      <View style={styles.territoryHead}>
        <BlockHead title="Territory" />
      </View>
      <View style={styles.guildLayer}>
        <SwitchRow testID="pref-guild-layer" title="Guild territory" detail="Show zones you’ve explored" value={guildLayer} onChange={setGuildLayer} />
      </View>
    </PushedScreen>
  );
}

/** The two switches (design/sound-and-motion A2 to A5). They count at once and stay on this phone. */
export function SoundScreen() {
  const back = useBack();
  const { music, sounds, change } = useSound();
  return (
    <PushedScreen place="camp" title="Sound" testID="sound-screen" onBack={back}>
      <View style={styles.music}>
        <SwitchRow testID="pref-music" title="Music" detail="Stops during adventures" value={music} onChange={(on) => change({ music: on })} />
      </View>
      <View style={styles.sounds}>
        <SwitchRow level testID="pref-sounds" title="Sounds" value={sounds} onChange={(on) => change({ sounds: on })} />
      </View>
      <AppText variant="introNote" tone="textSecondary" style={styles.silent}>Silent mode mutes both.</AppText>
    </PushedScreen>
  );
}

const links = {
  osm: "https://www.openstreetmap.org/copyright",
  openFreeMap: "https://openfreemap.org/",
  openMapTiles: "https://openmaptiles.org/",
} as const;

// The bundled fonts (Jersey 20 and Signika) and the libraries the app ships.
const LICENCES = [
  ["Leaflet", "BSD-2-Clause"],
  ["H3", "Apache-2.0"],
  ["Jersey 20", "OFL-1.1"],
  ["Signika", "OFL-1.1"],
  ["React Native and Expo", "MIT"],
  ["Supabase client", "MIT"],
] as const;

const TRACKS = audioFiles.filter(({ kind, licence }) => kind === "music" && licence !== "Own work");
const RECORDINGS = audioCredits(audioFiles.filter(({ kind }) => kind !== "music")).map(({ author }) => author);

export function AboutScreen() {
  const back = useBack();
  const open = (url: string) => () => void Linking.openURL(url);
  return (
    <PushedScreen place="camp" title="Map data" testID="about-screen" onBack={back}>
      <View style={styles.dataHead}>
        <BlockHead title="Map data" />
      </View>
      <View style={styles.dataRows}>
        <FactRow strong height={55} trailingIcon="external" label="OpenStreetMap contributors" value="ODbL" onPress={open(links.osm)} accessibilityHint="Opens the copyright page in your browser" />
        <FactRow strong height={55} trailingIcon="external" label="OpenFreeMap" value="Tiles" onPress={open(links.openFreeMap)} accessibilityHint="Opens in your browser" />
        <FactRow strong height={55} trailingIcon="external" label="OpenMapTiles" value="Schema" onPress={open(links.openMapTiles)} accessibilityHint="Opens in your browser" />
      </View>
      <View style={styles.licenceHead}>
        <BlockHead title="Licences" />
      </View>
      <View style={styles.licences}>
        {LICENCES.map(([name, licence]) => <FactRow key={name} height={50} label={name} value={licence} valueTone="textSecondary" />)}
      </View>
      <View style={styles.licenceHead}>
        <BlockHead title="Music" />
      </View>
      <View style={styles.licences} testID="music-credits">
        {TRACKS.map(({ title, author }) => <FactRow key={title} height={50} label={title} value={author} valueTone="textSecondary" />)}
      </View>
      <View style={styles.licenceHead}>
        <BlockHead title="Sounds" />
      </View>
      <AppText variant="introNote" tone="textSecondary" style={styles.recordings} testID="sound-credits">
        {`With recordings by ${RECORDINGS.slice(0, -1).join(", ")} and ${RECORDINGS.at(-1)}. All music and recordings are CC0.`}
      </AppText>
      {version && <AppText variant="caption" tone="textTertiary" align="center" style={styles.version}>{`Wayborn version ${version}`}</AppText>}
    </PushedScreen>
  );
}


// Positions from design/journeys 38, 40, K02, K03 and K05 (screen y; the body starts at 111, 10 apart).
const styles = StyleSheet.create({
  // design/places profile 24: the first row at 112.
  list: { marginTop: -1 },
  accountRows: { marginTop: 19 },
  nameNote: { marginTop: 4, lineHeight: 55, marginLeft: 2 },
  signInHead: { marginTop: 23, marginLeft: 2 },
  methods: { marginTop: -2 },
  googleNote: { marginTop: -1, lineHeight: 45, marginLeft: 2 },
  exits: { marginTop: 7 },
  delete: { marginTop: 4 },
  competeHead: { marginTop: 6, marginLeft: 2 },
  compete: { marginTop: 4 },
  accessHead: { marginTop: 10, marginLeft: 2 },
  access: { marginTop: -2 },
  twoLines: { lineHeight: 18, marginLeft: 2 },
  idle: { marginTop: 10, minHeight: 81, justifyContent: "center", gap: 8 },
  duringHead: { marginTop: 18, marginLeft: 2 },
  during: { marginTop: 10, minHeight: 77, justifyContent: "center" },
  locationNotice: { marginTop: 19 },
  foot: { marginTop: "auto", paddingTop: 24 },
  browserNote: { lineHeight: 20, minHeight: 54, textAlignVertical: "center" },
  specHero: { marginTop: -5 },
  specMe: { position: "absolute", top: 50, alignSelf: "center" },
  specHead: { marginTop: 6, marginLeft: 2 },
  specLine: { marginTop: 1, minHeight: 68, justifyContent: "center" },
  specRows: { marginTop: 35 },
  styleHead: { marginTop: 26, marginLeft: 2 },
  styles: { flexDirection: "row", gap: 10, marginTop: 16 },
  territoryHead: { marginTop: 42, marginLeft: 2 },
  guildLayer: { marginTop: 23 },
  music: { marginTop: 10 },
  sounds: { marginTop: 14 },
  silent: { marginTop: 17, marginLeft: 3, lineHeight: 24 },
  recordings: { marginTop: 9, marginLeft: 2, lineHeight: 20 },
  dataHead: { marginTop: 15, marginLeft: 2 },
  dataRows: { marginTop: 3, gap: 1 },
  licenceHead: { marginTop: 14, marginLeft: 2 },
  licences: { marginTop: 9, gap: 1 },
  version: { marginTop: 14 },
});
