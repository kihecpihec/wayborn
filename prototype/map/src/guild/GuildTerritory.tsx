// The guild's territory (design/places guild 12, 13): the hall's map, taken down and read. Only ground inside the viewer's
// own explored map is ever drawn; the streets and places around it are left out.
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
import { heldText, zoneCount, zonesText } from "./model";
import { UNDER, guildGround, tableArt } from "./scenes";

export function GuildTerritoryScreen() {
  const router = useRouter();
  const openTab = useOpenTab();
  const { state, ground } = useGuild();
  const { view } = useOwnGuild();
  const guild = state?.guild ?? null;
  const cells = useMemo(() => (guild && ground.data ? ground.data.cells.map(([cell]) => cell) : null), [guild, ground.data]);
  const mine = view?.roster?.find((entry) => entry.you);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));
  const showOnMap = () => {
    const framing = focusBounds(cells ?? []);
    if (framing) requestMapFocus(framing);
    openTab("/");
  };
  return (
    <PlaceScreen testID="guild-territory-screen" place="hall" headerPlace="hall" ground={guildGround} art={tableArt(guild?.emblem ?? "heron", cells)}
      header={<PlaceNavHeader title="Guild territory" onBack={back} />}>
      {(bottom) => (
        <UnderScene from={UNDER.table} headerEnd={100} bottom={bottom}>
          {state && !guild ? (
            <FireMessage title="No guild" line="Join or start a guild first." style={styles.message} action={<Button label="Back to Guild" onPress={() => openTab("/guild")} />} />
          ) : !cells || !guild ? (ground.status === "offline" ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load your guild’s ground." style={styles.message} action={<Button icon="retry" label="Try again" onPress={() => void ground.reload()} />} />
          ) : <View style={styles.loading}><LoadingText /></View>) : cells.length ? (
            <>
              <TableMap label={`Shape of ${guild.name}'s ground inside your revealed map, ${zonesText(zoneCount(cells))}`} />
              <View style={styles.totals}>
                {[{ value: heldText(guild.areaM2), label: "Guild territory" }, { value: mine ? heldText(mine.areaM2) : "–", label: "You hold" }].map(({ value, label }) => (
                  <View key={label} style={styles.total} accessible accessibilityLabel={`${label}: ${value}`}>
                    <AppText variant="postNumber" align="center" numberOfLines={1}>{value}</AppText>
                    <AppText variant="adventureWhen" tone="textSecondary" align="center" numberOfLines={1}>{label}</AppText>
                  </View>
                ))}
              </View>
              <AppText variant="placeLine" tone="textSecondary" align="center" style={styles.line}>Only ground you’ve explored is shown.</AppText>
              <Button testID="guild-show-on-map" label="Show on map" icon="map" onPress={showOnMap} style={styles.action} />
            </>
          ) : (
            <FireMessage title="No guild territory visible yet" line="Explore more of the map to reveal guild territory." style={styles.message}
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

// The frame's y: the totals 392, the line 470, the action 516.
const styles = StyleSheet.create({
  message: { marginHorizontal: -20, paddingTop: 24 },
  loading: { marginTop: 24, alignItems: "center" },
  totals: { flexDirection: "row", marginTop: 20 },
  total: { flex: 1, gap: 1 },
  line: { marginTop: 28 },
  action: { marginTop: 25 },
});
