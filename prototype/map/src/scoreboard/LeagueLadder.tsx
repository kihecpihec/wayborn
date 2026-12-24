// All leagues (design/places frontier 24, 26): seven ledges on one mountain, players and guilds apart. You stand on your own
// confirmed ledge only; if your league is unknown, nobody stands anywhere and no ledge is marked.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PlaceNavHeader, PlaceScreen, UnderScene, useSceneScale } from "../places/PlaceScreen";
import { AppText as T, HeaderIconButton, Segmented, places } from "../ui";
import type { League } from "./LeaguePanel";
import { LEDGE_BADGES, LEDGE_STEP } from "./ledge";
import { confirmedTier, ladderMark, ladderTiers, type LadderMark, type LeagueLadder as Ladder } from "./leagueTier";
import { SummitRow } from "./StandingsPieces";
import { HEADER, ladderArt, summitGround } from "./summit";
import type { EmblemId } from "../guild/types";

const MARK: Record<LadderMark, string> = { up: "Move up", current: "Current", down: "Move down" };

export function LeagueLadder({ player, guild, initial, look, emblem, onBack }: {
  player: League | null | undefined;
  guild: League | null | undefined;
  initial: Ladder;
  look: unknown;
  /** Your guild's emblem. */
  emblem: EmblemId | null;
  onBack: () => void;
}) {
  const router = useRouter();
  const scale = useSceneScale();
  const [ladder, setLadder] = useState<Ladder>(initial);
  const current = confirmedTier(ladder === "guild" ? guild : player);
  const openRules = () => router.push({ pathname: "/frontier/[page]", params: { page: "rules", section: ladder === "guild" ? "guilds" : "league" } });
  const y = (frame: number) => (frame - HEADER.pushedSwitch) * scale;
  return (
    <PlaceScreen testID="frontier-leagues" place="summit" headerPlace="summitHeader" ground={summitGround} art={ladderArt(ladder, current, { look, emblem })}
      header={
        <PlaceNavHeader tight title="Leagues" onBack={onBack} accessory={<HeaderIconButton icon="info" accessibilityLabel="Rules" onPress={openRules} />}>
          <Segmented label="League ladder" options={[{ value: "player", label: "Player" }, { value: "guild", label: "Guild" }]} value={ladder} onChange={setLadder} />
        </PlaceNavHeader>
      }>
      {(bottom) => (
        <UnderScene from={HEADER.pushedSwitch} headerEnd={HEADER.pushedSwitch} bottom={bottom}>
          <View accessibilityRole="list" style={[styles.ledges, { height: y(752) }]}>
            {ladderTiers().map((tier, i) => {
              const mark = ladderMark(tier, current);
              const own = mark === "current";
              return (
                <View key={tier.id} testID={"league-tier-" + tier.id} accessible accessibilityLabel={[tier.name, mark && MARK[mark]].filter(Boolean).join(", ")}
                  style={[styles.ledge, { left: LEDGE_BADGES[i] * scale, top: y(166 + LEDGE_STEP * i), height: 62 * scale, paddingLeft: 70 * scale }]}>
                  <T variant="ladderTier" chrome style={own && { color: tier.tone }}>{tier.name}</T>
                  {mark ? <T variant="roundLeft" chrome tone={mark === "up" ? "textSuccess" : undefined} style={own ? { color: tier.tone } : mark === "down" ? { color: places.fall } : null}>{MARK[mark]}</T> : null}
                </View>
              );
            })}
          </View>
          {!current ? (
            <T variant="placeLine" tone="textSecondary" align="center" style={styles.none}>
              {ladder === "guild" ? "Your guild has no rank this round." : "Players enter automatically. Your rank isn’t available yet."}
            </T>
          ) : null}
          <SummitRow icon="help" title={ladder === "guild" ? "How guilds move up" : "How players move up"} onPress={openRules} />
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const styles = StyleSheet.create({
  ledges: { marginHorizontal: -20 },
  ledge: { position: "absolute", justifyContent: "center", gap: 1 },
  none: { marginBottom: 8 },
});
