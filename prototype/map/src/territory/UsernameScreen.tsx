// Change username (SET-02, design/journeys K01): the equipped portrait, the name field and Save name.
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AvatarPortrait, journeys } from "../ui";
import { faceSprite } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { DisplayNameForm } from "./DisplayNameForm";
import { useTerritoryProfile } from "./TerritoryProfileProvider";

export function UsernameScreen() {
  const router = useRouter();
  const { displayName, save } = useTerritoryProfile();
  const { look } = useEconomy();
  const back = () => (router.canGoBack() ? router.back() : router.navigate("/"));
  return (
    <PushedScreen place="camp" title="Change username" testID="username-screen" onBack={back}>
      <View style={styles.portrait}>
        <AvatarPortrait size={84} source={faceSprite(look)} well={journeys.portraitWell} />
      </View>
      <DisplayNameForm screen key={displayName ?? ""} initial={displayName ?? ""} confirmLabel="Save name" save={save} onSaved={back} />
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  // design/journeys K01: the 84 pt portrait at 144, centred; the form 67 pt under it.
  portrait: { alignItems: "center", marginTop: 33, marginBottom: 57 },
});
