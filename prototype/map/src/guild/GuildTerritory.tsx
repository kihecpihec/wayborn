// The guild's territory (design/places guild 12, 13): the hall's map, taken down and read. It shows the ground of every member
// in their own color, also where the player hasn't been (change 0071). The server draws it, so no unexplored place reaches the
// phone; the streets around it are left out, and what is far apart is drawn closer together.
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { FireMessage } from "../activity/FireMessage";
import { focusBounds, requestMapFocus } from "../map/mapFocus";
import { at } from "../places/Camp";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale } from "../places/PlaceScreen";
import { AppText, Button, LoadingText } from "../ui";
import { useGuild, useOwnGuild } from "./GuildProvider";
import { groundLabel, heldText } from "./model";
import { UNDER, clothOf, guildGround, tableArt } from "./scenes";

export function GuildTerritoryScreen() {
  const router = useRouter();
  const openTab = useOpenTab();
  const { state, ground, picture } = useGuild();
  const { view } = useOwnGuild();
  const guild = state?.guild ?? null;
  const map = guild ? picture.data : null;
  const mine = view?.roster?.find((entry) => entry.you);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));
  /** The World Map still shows only explored ground. */
  const framing = useMemo(() => focusBounds((ground.data?.cells ?? []).map(([cell]) => cell)), [ground.data]);
  const showOnMap = () => {
    if (framing) requestMapFocus(framing);
    openTab("/");
  };
  return (
    <PlaceScreen testID="guild-territory-screen" place="hall" headerPlace="hall" ground={guildGround} art={tableArt(guild?.emblem ?? "heron", map)}
      header={<PlaceNavHeader title="Guild territory" onBack={back} />}>
      {(bottom) => (
        <UnderScene from={UNDER.table} headerEnd={100} bottom={bottom}>
          {state && !guild ? (
            <FireMessage title="No guild" line="Join or start a guild first." style={styles.message} action={<Button label="Back to Guild" onPress={() => openTab("/guild")} />} />
          ) : !map || !guild ? (picture.status === "offline" ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your guild’s ground." style={styles.message} action={<Button icon="retry" label="Try again" onPress={() => void picture.reload()} />} />
          ) : <View style={styles.loading}><LoadingText /></View>) : map.members.length ? (
            <>
              <TableMap label={groundLabel(guild.name, map)} />
              <View style={styles.totals}>
                {[{ value: heldText(guild.areaM2), label: "Guild territory" }, { value: mine ? heldText(mine.areaM2) : "–", label: "You hold" }].map(({ value, label }) => (
                  <View key={label} style={styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
                    <AppText variant="postNumber" align="center" numberOfLines={1}>{value}</AppText>
                    <AppText variant="adventureWhen" tone="textSecondary" align="center" numberOfLines={1}>{label}</AppText>
                  </View>
                ))}
              </View>
              {/* The map above says the same to a screen reader. */}
              <View testID="guild-ground-colors" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={styles.names}>
                {map.members.map((member) => {
                  const { fill, edge } = clothOf(member, guild.emblem);
                  return (
                    <View key={member.name} style={styles.name}>
                      <View style={[styles.square, { backgroundColor: fill, borderColor: edge }]} />
                      <AppText variant="placeLine" numberOfLines={1}>{member.you ? "You" : member.name}</AppText>
                    </View>
                  );
                })}
              </View>
              <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.line}>Ground that is far apart is drawn closer together.</AppText>
              {framing ? <Button testID="guild-show-on-map" label="Show on map" icon="map" onPress={showOnMap} style={styles.action} /> : null}
            </>
          ) : (
            <FireMessage title="No guild territory yet" line="Close a loop on the map to capture your guild’s first ground." style={styles.message}
              action={<Button testID="guild-go-to-map" label="Go to map" icon="map" onPress={showOnMap} />} />
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

/** The drawn ground, for assistive technology: the picture itself is silent. */
function TableMap({ label }: { label: string }) {
  const scale = useSceneScale();
  return <View testID="guild-ground" accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none" style={at(scale, 24, 5, 339, 228)} />;
}

// The frame's y: the totals 392, the colors and their names from 456, the line and the action under them.
const styles = StyleSheet.create({
  message: { marginHorizontal: -20, paddingTop: 24 },
  loading: { marginTop: 24, alignItems: "center" },
  totals: { flexDirection: "row", marginTop: 20 },
  total: { flex: 1, gap: 1 },
  names: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 16, rowGap: 8, marginTop: 20 },
  name: { flexDirection: "row", alignItems: "center", gap: 7, maxWidth: "100%" },
  square: { width: 16, height: 16, borderWidth: 2 },
  line: { marginTop: 16 },
  action: { marginTop: 18 },
});
