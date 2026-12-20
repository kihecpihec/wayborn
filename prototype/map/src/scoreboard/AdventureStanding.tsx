// A confirmed adventure's standing (design/journeys S22): the place it left you in and the way to the board.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useAccountId } from "../AccountContext";
import { AppText as T, Icon, journeys } from "../ui";
import { scoreboardApi } from "./api";
import type { StandingsView } from "./types";
import { ordinal } from "./model";

export function AdventureStanding({ id, onShown }: { id: string; onShown?: (shown: boolean) => void }) {
  const account = useAccountId();
  const router = useRouter();
  const [loaded, set] = useState<{ account: string; id: string; result: StandingsView | null }>();
  const result = loaded?.account === account && loaded.id === id ? loaded.result : null;
  useEffect(() => {
    let live = true;
    void scoreboardApi(account)
      .outcome(id)
      .then((v) => {
        if (live) set({ account, id, result: v });
      });
    return () => {
      live = false;
    };
  }, [account, id]);
  const shown = result?.status === "ok" && !!result.own && !!result.scope?.code && !!result.scope.label;
  useEffect(() => onShown?.(shown), [onShown, shown]);
  if (!shown) return null;
  const { own, scope } = result!;
  const place = own!.rank ?? own!.place;
  const title = place ? `${ordinal(place)} in ${scope!.label}` : `${own!.points} pts in ${scope!.label}`;
  const open = result!.phase === "active" ? () => router.push({ pathname: "/frontier", params: { section: "local", area: scope!.code! } }) : undefined;
  const parts = [
    own!.neededCells ? `${own!.neededCells} more to qualify` : place ? `${own!.points} pts` : "Qualified",
    place && own!.private ? "Private" : null,
    open ? "View Frontier" : null,
  ].filter((p): p is string => !!p);
  const content = (
    <>
      <Icon name="trophy" size={26} color={journeys.onAccent} />
      <View style={styles.text}>
        <T variant="standingCardTitle" numberOfLines={1} style={styles.ink}>{title}</T>
        <View style={styles.line}>
          {parts.map((part, i) => (
            <View key={part} style={styles.part}>
              {i ? <View style={styles.divider} /> : null}
              <T variant="standingCardLine" numberOfLines={1} style={styles.ink}>{part}</T>
            </View>
          ))}
        </View>
      </View>
      {open ? <Icon name="chevronRight" size={22} color={journeys.onAccent} /> : null}
    </>
  );
  const label = [title, ...parts].join(", ");
  if (!open) return <View testID="result-standing" style={styles.card} accessible accessibilityLabel={label}>{content}</View>;
  return (
    <Pressable testID="result-standing" accessibilityRole="button" accessibilityLabel={label} onPress={open}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // S22: 354 × 73 from x 18, the trophy at 17, the text at 60, the chevron ending 15 pt from the edge.
  card: {
    height: 73,
    marginHorizontal: -2,
    borderRadius: 17,
    backgroundColor: journeys.mint,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 17,
    paddingRight: 15,
  },
  pressed: { opacity: 0.8 },
  ink: { color: journeys.onAccent },
  text: { flex: 1, marginLeft: 17, minWidth: 0 },
  line: { flexDirection: "row", alignItems: "center", height: 22 },
  part: { flexDirection: "row", alignItems: "center" },
  divider: { width: 1, height: 14, marginHorizontal: 10, backgroundColor: journeys.onAccent, opacity: 0.52 },
});
