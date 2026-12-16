// R01 to R03: what one confirmed adventure added, as the server recorded it. Nothing is estimated here.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText } from "../ui";
import { progressionApi } from "./api";
import { buildReceipt, comparison, honorName } from "./model";
import { grantIcon } from "./LevelScreens";
import { Group, RewardRow } from "./parts";
import { PATHS, PATH_NAMES } from "./rules";
import type { AdventureRewards as Added } from "./types";

export function AdventureRewards({ expeditionId }: { expeditionId: string }) {
  const router = useRouter();
  const accountId = useAccountId();
  const economy = useEconomy();
  const [added, setAdded] = useState<Added | null>(null);
  const active = !!economy.progression;
  useEffect(() => {
    let live = true;
    if (active) {
      void progressionApi(accountId).adventure(expeditionId).then((result) => {
        if (live && result?.status === "ok") setAdded(result);
      });
    }
    return () => {
      live = false;
    };
  }, [accountId, expeditionId, active]);
  if (!added) return null;
  const receipt = buildReceipt(added.grants);
  if (!receipt && !added.paths.length) return null;
  const compare = economy.progression && added.day === economy.progression.today.day ? comparison(economy.progression) : null;
  const name = (id: string) => economy.state?.catalog.find((item) => item.id === id)?.name ?? id;
  const paths = PATHS.filter((path) => added.paths.includes(path));
  return (
    <View style={styles.block} testID="adventure-rewards">
      {receipt?.levels.length || receipt?.coins ? (
        <View style={styles.line}>
          <AppText variant="goalLevel" tone="textAccent" style={styles.grow}>
            {receipt.levels.length ? `Level ${receipt.levels.at(-1)}` : "Rewards"}
          </AppText>
          {receipt.coins ? <AppText variant="link" tone="textAccent">{`+${receipt.coins} Coins`}</AppText> : null}
        </View>
      ) : null}
      <Group>
        {receipt?.items.map((id, i) => (
          <RewardRow key={id} divided={i > 0} image={itemIcon(id)} title={name(id)} detail="View reward" onPress={() => {
            router.back();
            router.push(`/item/${id}`);
          }} />
        ))}
        {receipt?.honors.map((grant) => <RewardRow key={grant.key} divided image={grantIcon(grant)} title={honorName(grant.key)} detail="Honor" />)}
        {receipt?.backdrops.map((id) => <RewardRow key={id} divided image={BACKDROP_THUMBS[id]} title={honorName(`backdrop:${id}`)} detail="Backdrop unlocked" />)}
        {paths.length ? (
          <RewardRow divided testID="adventure-paths" image={SYMBOL_ICONS[paths[0]]}
            title={paths.length === 3 ? "All three paths" : paths.map((path) => PATH_NAMES[path]).join(" and ")}
            detail={paths.length === 1 ? "One day added" : "One day added to each"} />
        ) : null}
        {compare ? (
          <RewardRow divided testID="adventure-trial" image={SYMBOL_ICONS.triple_compass} title="Triple compass" detail="Compare today’s adventures"
            onPress={() => {
              router.back();
              router.push("/goals/trial-result");
            }} />
        ) : null}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 10 },
  line: { flexDirection: "row", alignItems: "center" },
  grow: { flex: 1 },
});
