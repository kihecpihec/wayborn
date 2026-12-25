// All leagues (design/places frontier/giant 6): the seven heads on top of each other, for players or for guilds. Only the head
// of your confirmed league is awake and holds you out on a ledge; if your league is unknown, all of them sleep.
import { StyleSheet, View } from "react-native";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, HeaderIconButton, LeagueBadge, places } from "../ui";
import type { EmblemId } from "../guild/types";
import type { League } from "./LeaguePanel";
import { TOWER, towerArt } from "./GiantScene";
import { confirmedTier, ladderMark, ladderTiers, type LadderMark, type LeagueLadder as Ladder } from "./leagueTier";

const MARK: Record<LadderMark, string> = { up: "Move up", current: "Current", down: "Move down" };
/** The frame's y of the header's lower edge on a pushed screen. */
const HEADER = 100;

export function LeagueLadder({ data, ladder, look, emblem, onBack, onInfo }: {
  data: League | null | undefined;
  ladder: Ladder;
  look: unknown;
  /** Your guild's emblem. */
  emblem: EmblemId | null;
  onBack: () => void;
  onInfo: () => void;
}) {
  const scale = useSceneScale();
  const current = confirmedTier(data);
  const guild = ladder === "guild";
  return (
    <PlaceScreen testID="frontier-leagues" place="summit" headerPlace="tower" ground={places.tower} art={{ ...towerArt(current?.rank ?? null, guild ? { emblem } : { look }), anchor: HEADER }}
      header={<PlaceNavHeader title={guild ? "Guild leagues" : "Leagues"} onBack={onBack} accessory={<HeaderIconButton filled icon="info" accessibilityLabel="Rules and rewards" testID="frontier-info" onPress={onInfo} />} />}>
      {(bottom) => (
        <UnderScene from={HEADER} headerEnd={HEADER} bottom={bottom}>
          <View accessibilityRole="list" style={[styles.heads, { height: (TOWER.rows * 3 - HEADER - 60) * scale }]}>
            {ladderTiers().map((tier, i) => {
              const mark = ladderMark(tier, current);
              return (
                <View key={tier.id} testID={"league-tier-" + tier.id} accessible accessibilityLabel={[tier.name, mark && MARK[mark]].filter(Boolean).join(", ")}
                  style={[styles.head, { left: 228 * scale, top: ((TOWER.top + TOWER.step * i) * 3 + 20 - HEADER) * scale, height: 52 * scale }]}>
                  <LeagueBadge ladder={ladder} tier={tier.rank} size={44 * scale} label={false} />
                  <View>
                    <T variant="towerTier" chrome tone={mark === "current" ? "textAccent" : undefined} style={shade}>{tier.name}</T>
                    {mark ? <T variant="stoneLabel" chrome tone={mark === "up" ? "textSuccess" : undefined} style={[styles.mark, shade, mark === "down" && { color: "#ffd0c2" }]}>{MARK[mark]}</T> : null}
                  </View>
                </View>
              );
            })}
          </View>
          {current || data === undefined ? null : <T variant="giantLine" align="center" style={shade}>{guild ? "Your guild has no league this round." : "Players enter automatically. Your league isn’t available yet."}</T>}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}
const shade = { textShadowColor: "#080a1899", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 } as const;

const styles = StyleSheet.create({
  heads: { marginHorizontal: -20 },
  head: { position: "absolute", flexDirection: "row", alignItems: "center", gap: 9 },
  mark: { marginTop: -5 },
});
