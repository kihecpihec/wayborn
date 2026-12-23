// Activity, the campfire at night (design/places activity): the private journal and friends' shared adventures.
import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PlaceScreen, PlaceTabHeader } from "../places/PlaceScreen";
import { FriendsFeed } from "../social/FriendsFeed";
import { useSocial } from "../social/SocialProvider";
import { Segmented, places } from "../ui";
import { nightSky } from "./Campfire";
import { Journal } from "./Journal";

export function ActivityScreen() {
  const router = useRouter();
  const { unread } = useSocial();
  const [tab, setTab] = useState<"journal" | "friends">("journal");
  // FEED-12: an inbox link opens Friends on one story; "Back to friends" clears it.
  const params = useLocalSearchParams<{ view?: string; story?: string }>();
  const link = params.view === "friends" ? (params.story ?? "") : null;
  const [followed, setFollowed] = useState<string | null>(null);
  if (link !== followed) {
    setFollowed(link);
    if (link !== null) setTab("friends");
  }
  const story = tab === "friends" && typeof params.story === "string" && params.story ? params.story : undefined;
  const header = (
    <PlaceTabHeader title="Activity" actions={[
      { icon: "friends", label: "Friends", testID: "open-friends", onPress: () => router.push("/friends") },
      { icon: "bell", label: unread > 0 ? `Inbox, ${unread} unread` : "Inbox", testID: "open-inbox", marked: unread > 0, onPress: () => router.push("/inbox") },
    ]}>
      <Segmented label="Activity view" value={tab} onChange={setTab} options={[{ value: "journal", label: "Journal" }, { value: "friends", label: "Friends" }]} />
    </PlaceTabHeader>
  );
  return (
    <PlaceScreen testID="activity-screen" place="campfire" headerPlace="campfire" ground={places.night} art={nightSky} header={header} contentKey={tab}>
      {(bottom) => (tab === "friends"
        ? <FriendsFeed bottom={bottom} story={story} onCloseStory={() => router.setParams({ story: undefined, view: undefined })} />
        : <Journal bottom={bottom} />)}
    </PlaceScreen>
  );
}
