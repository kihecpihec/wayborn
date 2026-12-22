// design/journeys T04 "Your territory": tapping your own ground on the Map shows your equipped scene,
// your league, guild and ownership, then Level / Explored / Held now from confirmed values only.
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Figures, Icon, Rule, color } from "../ui";
import { useEconomy } from "../economy/EconomyProvider";
import { useGuild } from "../guild/GuildProvider";
import { useTerritoryProfile } from "./TerritoryProfileProvider";
import { useProfileModel } from "../profile/ProfileScreen";
import { FooterLink, LeaguePill, PairRow, ProfileScene, useOwnLeagueTier } from "../profile/parts";
import { formatArea, placesArea } from "../progressDisplay";

export function YourTerritoryScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const guild = useGuild().state?.guild ?? null;
  const { displayName } = useTerritoryProfile();
  const model = useProfileModel();
  const league = useOwnLeagueTier();
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  const ready = model.kind === "ready" ? model : null;
  const held = economy.records
    ? economy.records.territoryCells > 0
      ? formatArea(placesArea(economy.records.territoryCells))
      : "0"
    : "–";

  return (
    <PushedScreen title="Your territory" testID="your-territory" onBack={back}>
      <View>
        <ProfileScene look={economy.look} backdrop={economy.backdrop} pet={economy.pet} raised={!!league}>
          {league && (
            <LeaguePill tier={league} onPress={() => router.push({ pathname: "/frontier", params: { section: "league" } })} />
          )}
        </ProfileScene>
        <View style={styles.name}>
          <AppText variant="playerName" align="center" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {displayName ?? "You"}
          </AppText>
        </View>
        <View style={styles.pair}>
          <PairRow
            guild={guild}
            onGuild={() => router.navigate("/guild")}
            right={{ icon: "flag", iconColor: color.success, label: "Owner", value: "You", testID: "territory-owner" }}
          />
        </View>
        <Rule style={styles.rule} />
        <View style={styles.summary}>
          <Figures
            items={[
              { value: ready ? String(ready.level) : "–", label: "Level" },
              { value: ready ? ready.area : "–", label: "Explored" },
              { value: held, label: "Held now" },
            ]}
          />
        </View>
        <View style={styles.notice}>
          <Icon name="map" size={20} color={color.info} />
          <AppText variant="noticeText" style={styles.noticeText}>
            You hold this ground. It stays explored even if someone else takes it.
          </AppText>
        </View>
        <Button label="My profile" icon="person" onPress={() => router.navigate("/profile")} style={styles.action} />
        <View style={styles.footer}>
          <FooterLink label="Back to map" tone="textPrimary" onPress={back} />
        </View>
      </View>
    </PushedScreen>
  );
}

// Offsets are the frame's (content starts at y 113): name 344, pair 394, rule 474, summary 503,
// notice 594, button 688, link 757.
const styles = StyleSheet.create({
  name: { height: 45, marginTop: 12.25, justifyContent: "center" },
  pair: { marginTop: 5 },
  rule: { marginTop: 12 },
  summary: { marginTop: 28, marginHorizontal: -4, height: 67 },
  notice: {
    minHeight: 65,
    marginTop: 24,
    marginHorizontal: -2,
    paddingLeft: 15,
    paddingRight: 13,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    backgroundColor: color.surfaceCard,
  },
  noticeText: { flex: 1 },
  action: { marginTop: 29 },
  footer: { marginTop: 15, marginHorizontal: -2 },
});
