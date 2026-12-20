// R01 to R03: what one confirmed adventure added, as the server recorded it. Nothing is estimated here.
import { useEffect, useState } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { SLOT_LABELS } from "../economy/model";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { FlatRow } from "../ui";
import { progressionApi } from "./api";
import { buildReceipt, comparison, honorName } from "./model";
import { grantIcon } from "./LevelScreens";
import { LEVEL_ITEMS, PATHS, PATH_NAMES } from "./rules";
import type { AdventureRewards as Added } from "./types";

/** The grants of one confirmed adventure, once the server has answered; null until then. */
export function useAdventureRewards(expeditionId: string | undefined, confirmed: boolean) {
  const accountId = useAccountId();
  const economy = useEconomy();
  const [added, setAdded] = useState<Added | null>(null);
  const active = confirmed && !!expeditionId && !!economy.progression;
  useEffect(() => {
    let live = true;
    if (active) {
      void progressionApi(accountId).adventure(expeditionId!).then((result) => {
        if (live && result?.status === "ok") setAdded(result);
      });
    }
    return () => {
      live = false;
    };
  }, [accountId, expeditionId, active]);
  if (!added) return null;
  const receipt = buildReceipt(added.grants);
  const paths = PATHS.filter((path) => added.paths.includes(path));
  const compare = !!economy.progression && added.day === economy.progression.today.day && !!comparison(economy.progression);
  return { receipt, paths, compare, coins: receipt?.coins ?? 0 };
}

export type AdventureGrants = NonNullable<ReturnType<typeof useAdventureRewards>>;

// design/journeys 29: 44 pt pixel art; the title and the rule start at 58.
const art = (source: ImageSourcePropType) => (
  <Image source={source} resizeMode="contain" style={{ width: 44, height: 44, imageRendering: "pixelated" } as object} accessibilityIgnoresInvertColors />
);

/** New equipment, honors, scenery and mastery days, one ruled row each (design/journeys 29). */
export function AdventureRewards({ added }: { added: AdventureGrants }) {
  const router = useRouter();
  const economy = useEconomy();
  const { receipt, paths } = added;
  const item = (id: string) => economy.state?.catalog.find((entry) => entry.id === id);
  if (!receipt?.items.length && !receipt?.honors.length && !receipt?.backdrops.length && !paths.length) return null;
  return (
    <View testID="adventure-rewards">
      {receipt?.items.map((id) => {
        const slot = item(id)?.slot;
        const level = LEVEL_ITEMS.find((entry) => entry.id === id)?.level;
        const unlocked = slot ? `${SLOT_LABELS[slot]} unlocked` : "Unlocked";
        return (
          <FlatRow key={id} ruled small leading={art(itemIcon(id))} title={item(id)?.name ?? id}
            detail={level ? [`Level ${level}`, unlocked] : unlocked} height={72} onPress={() => {
              router.back();
              router.push(`/item/${id}`);
            }} />
        );
      })}
      {receipt?.honors.map((grant) => (
        <FlatRow key={grant.key} ruled small leading={art(grantIcon(grant) as ImageSourcePropType)} title={honorName(grant.key)} detail="Honor" height={66} />
      ))}
      {receipt?.backdrops.map((id) => (
        <FlatRow key={id} ruled small leading={art(BACKDROP_THUMBS[id])} title={honorName(`backdrop:${id}`)} detail="Backdrop unlocked" height={66} />
      ))}
      {paths.length ? (
        <FlatRow testID="adventure-paths" ruled small leading={art(SYMBOL_ICONS[paths[0]])} height={66}
          title={paths.length === 3 ? "All three paths" : paths.map((path) => PATH_NAMES[path]).join(" and ")}
          detail={paths.length === 1 ? "1 day added" : "1 day each"}
          onPress={() => {
            router.back();
            router.push("/goals");
          }} />
      ) : null}
    </View>
  );
}

/** The way to today's Triple compass comparison, when this adventure is part of it. */
export function TrialComparisonRow() {
  const router = useRouter();
  return (
    <FlatRow testID="adventure-trial" ruled small leading={art(SYMBOL_ICONS.triple_compass)} title="Triple compass" detail="Compare today’s adventures"
      height={66} onPress={() => {
        router.back();
        router.push("/goals/trial-result");
      }} />
  );
}
