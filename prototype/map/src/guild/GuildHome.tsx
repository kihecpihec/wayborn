// The Guild tab (design/places guild): your guild's hall, or the street of guild houses while you have none. Every state
// is explained: loading, out of reach, the wait after leaving.
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { FireMessage } from "../activity/FireMessage";
import { PlaceScreen, PlaceTabHeader, UnderScene } from "../places/PlaceScreen";
import { Button, LoadingText } from "../ui";
import { GuildHall } from "./GuildHall";
import { useGuild } from "./GuildProvider";
import { GuildStreet } from "./GuildStreet";
import { UNDER, guildGround, hallArt } from "./scenes";

export function GuildHome() {
  const { state, status, refresh } = useGuild();
  useFocusEffect(useCallback(() => void refresh(), [refresh]));
  const offline = status === "offline";
  if (state) return state.guild ? <GuildHall state={state} guild={state.guild} offline={offline} /> : <GuildStreet state={state} offline={offline} />;
  // 05: the hall is dark and nobody is home.
  return (
    <PlaceScreen testID="guild-screen" place="hall" headerPlace="hall" ground={guildGround} art={hallArt(null)} contentKey="dark" header={<View style={styles.header}><PlaceTabHeader title="Guild" /></View>}>
      {(bottom) => (
        <UnderScene from={UNDER.hall} headerEnd={108} bottom={bottom}>
          {offline ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your guild." style={styles.message}
              action={<Button icon="retry" label="Try again" onPress={() => void refresh()} />} />
          ) : (
            <View style={styles.loading}><LoadingText /></View>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  // As tall as the lit hall's, so the room does not move when the light comes on.
  header: { minHeight: 56 },
  message: { marginHorizontal: -20, paddingTop: 15 },
  loading: { marginTop: 24, alignItems: "center" },
});
