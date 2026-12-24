// One thing by its id, from anywhere in the app: the stall with it already on you when the Shop sells it (design/places shop,
// Decided 1), your own tent for everything that is earned or given (shop 25 to 27).
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { useEconomy } from "./EconomyProvider";
import { GearScreen } from "./GearScreen";
import { OfflineNotice } from "./OfflineNotice";
import { ShopScreen } from "./ShopScreen";

export function ItemSheet() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useEconomy().state?.catalog.find((entry) => entry.id === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  if (!item)
    return (
      <PushedScreen place="camp" title="Item" testID="item-sheet" onBack={back}>
        <OfflineNotice what="this item" />
      </PushedScreen>
    );
  return item.source === "shop" ? <ShopScreen opened={item.id} /> : <GearScreen item={item} onBack={back} />;
}
