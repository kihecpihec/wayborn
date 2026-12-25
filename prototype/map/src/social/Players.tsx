// Friends and players to add as whole characters (design/places/players): a row to swipe, or a grid. A tap on someone
// opens their profile, where Remove friend, Block and Report are.
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import { FlatList, Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { useIsFocused, useRouter } from "expo-router";
import { Character } from "../avatar/Character";
import { pixelated } from "../places/Paper";
import { useLargeText } from "../places/PlaceScreen";
import { AppText, BlockHead, Tap, haptics, layout, usePlaceTheme } from "../ui";
import { requestMessage } from "./model";
import { useSocial } from "./SocialProvider";
import type { Friend, PlayerToAdd, RequestStatus } from "./types";

const shadow = require("../../assets/places/activity/shadow-cold.png");
/** On the Friends page. The row for someone without friends takes everything the server sends: ten. */
const GRID = 6;
const GAP = 10;

/** Asks for a friendship and remembers it, so Add becomes Requested without the card moving. A new list starts over. */
export function useAsk(list: unknown) {
  const { api } = useSocial();
  const [sent, setSent] = useState<{ list: unknown; names: ReadonlySet<string> }>({ list, names: new Set() });
  const [note, setNote] = useState("");
  const asked = sent.list === list ? sent.names : new Set<string>();
  const ask = async (name: string): Promise<RequestStatus | null> => {
    haptics.selection();
    const status = (await api.request(name))?.status ?? null;
    const done = status === "requested" || status === "friends";
    setNote(done ? "" : status ? requestMessage[status] : "Can’t reach Wayborn. The request was not sent.");
    if (done) setSent((was) => ({ list, names: new Set([...(was.list === list ? was.names : []), name]) }));
    return status;
  };
  return { asked, note, ask, clearNote: () => setNote("") };
}

/** Back from a profile, where the player may have added, removed or blocked someone. */
export function useReturn(reload: () => void) {
  const focused = useIsFocused();
  const left = useRef(false);
  const latest = useRef(reload);
  useEffect(() => {
    latest.current = reload;
  });
  useEffect(() => {
    if (!focused) left.current = true;
    else if (left.current) {
      left.current = false;
      latest.current();
    }
  }, [focused]);
}

function PlayerCard({ testID, name, look, detail, width, action }: {
  testID: string; name: string; look: unknown; detail?: string; width: number; action?: ReactElement;
}) {
  const router = useRouter();
  const place = usePlaceTheme();
  return (
    <View style={[styles.card, { width, backgroundColor: place?.surface }]} testID={testID}>
      <Tap accessibilityRole="link" accessibilityLabel={detail ? `${name}, ${detail}` : name} style={styles.who}
        onPress={() => router.push({ pathname: "/players/[name]", params: { name } })}>
        <View style={styles.person}>
          <Image source={shadow} resizeMode="stretch" accessibilityIgnoresInvertColors style={[styles.shadow, pixelated]} />
          <Character look={look} cell={3} left={0} top={0} still />
        </View>
        <AppText variant="rowLabel" align="center" numberOfLines={1}>{name}</AppText>
        {detail ? <AppText variant="rowDetail" tone="textSecondary" align="center" numberOfLines={1}>{detail}</AppText> : null}
      </Tap>
      {/* A button of its own: it never sits inside the link. */}
      {action}
    </View>
  );
}

function AddButton({ name, asked, onPress }: { name: string; asked: boolean; onPress: () => void }) {
  const place = usePlaceTheme();
  return (
    <Tap accessibilityRole="button" accessibilityLabel={asked ? `${name}, requested` : `Add ${name}`} accessibilityState={{ disabled: asked }} disabled={asked} onPress={onPress}
      style={[styles.add, !asked && { backgroundColor: place?.button }]}>
      <AppText variant="textAction" tone={asked ? "textSecondary" : "textAccent"} align="center" numberOfLines={1}>{asked ? "Requested" : "Add"}</AppText>
    </Tap>
  );
}

/** One row to swipe to the edge of the screen. */
function Strip<T extends { name: string }>({ people, testID, card }: { people: T[]; testID: string; card: (person: T, width: number) => ReactElement }) {
  const width = useLargeText() ? 140 : 105;
  return (
    <FlatList horizontal testID={testID} data={people} keyExtractor={(person) => person.name} renderItem={({ item }) => card(item, width)}
      showsHorizontalScrollIndicator={false} initialNumToRender={4} style={styles.strip} contentContainerStyle={styles.stripContent} />
  );
}

export function FriendStrip({ friends }: { friends: Friend[] }) {
  return (
    <Strip people={friends} testID="friend-strip" card={(friend, width) => (
      <PlayerCard testID={`friend-${friend.name}`} name={friend.name} look={friend.look} detail={friend.level ? `Level ${friend.level}` : undefined} width={width} />
    )} />
  );
}

type Adding = { players: PlayerToAdd[]; asked: ReadonlySet<string>; note: string; ask: (name: string) => unknown };
/** "Add friends": a row of ten on the tab, or six in a grid with their level on the Friends page. */
export function AddFriends({ players, asked, note, ask, grid = false }: Adding & { grid?: boolean }) {
  const screen = useWindowDimensions().width;
  const columns = useLargeText() ? 2 : 3;
  const cell = Math.floor((screen - 2 * layout.screenMargin - (columns - 1) * GAP) / columns);
  const add = useCallback((name: string) => <AddButton name={name} asked={asked.has(name)} onPress={() => void ask(name)} />, [asked, ask]);
  return (
    <View testID="add-friends">
      <BlockHead large title="Add friends" />
      {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" style={styles.note}>{note}</AppText> : null}
      {grid ? (
        <View style={styles.grid}>
          {players.slice(0, GRID).map(({ name, look, level, guild }) => (
            <PlayerCard key={name} testID={`player-${name}`} name={name} look={look} detail={guild ? "Your guild" : `Level ${level}`} width={cell} action={add(name)} />
          ))}
        </View>
      ) : (
        <Strip people={players} testID="player-strip" card={({ name, look }, width) => (
          <PlayerCard testID={`player-${name}`} name={name} look={look} width={width} action={add(name)} />
        )} />
      )}
    </View>
  );
}

// design/places/players 01 and 04: cards 105 wide in a row and 110 in the grid, 10 apart, the character 63 x 101 on it.
const styles = StyleSheet.create({
  card: { borderRadius: 14, overflow: "hidden" },
  who: { paddingTop: 10, paddingHorizontal: 6, paddingBottom: 8 },
  person: { height: 101, width: 63, alignSelf: "center" },
  shadow: { position: "absolute", left: 0, top: 80, width: 63, height: 18 },
  add: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  strip: { marginTop: 8, marginHorizontal: -layout.screenMargin, flexGrow: 0 },
  stripContent: { gap: GAP, paddingHorizontal: layout.screenMargin },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP, marginTop: 10 },
  note: { marginTop: 4 },
});
