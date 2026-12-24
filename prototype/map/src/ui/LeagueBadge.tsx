// Player (compass) and guild (fortified crest) league badges, design/journeys/badges.
// The PNGs are the 32 × 32 SVG originals rendered at 8× on whole pixels, so native
// downscaling keeps the edges sharp. A missing or invalid tier renders nothing.
import { Image, type ImageSourcePropType } from "react-native";
import { leagueTier, type LeagueLadder, type LeagueTierId } from "../scoreboard/leagueTier";

const art: Record<LeagueLadder, Record<LeagueTierId, ImageSourcePropType>> = {
  player: {
    bronze: require("../../assets/leagues/player-bronze.png"),
    silver: require("../../assets/leagues/player-silver.png"),
    gold: require("../../assets/leagues/player-gold.png"),
    platinum: require("../../assets/leagues/player-platinum.png"),
    diamond: require("../../assets/leagues/player-diamond.png"),
    master: require("../../assets/leagues/player-master.png"),
    legend: require("../../assets/leagues/player-legend.png"),
  },
  guild: {
    bronze: require("../../assets/leagues/guild-bronze.png"),
    silver: require("../../assets/leagues/guild-silver.png"),
    gold: require("../../assets/leagues/guild-gold.png"),
    platinum: require("../../assets/leagues/guild-platinum.png"),
    diamond: require("../../assets/leagues/guild-diamond.png"),
    master: require("../../assets/leagues/guild-master.png"),
    legend: require("../../assets/leagues/guild-legend.png"),
  },
};

/** The badge itself, for a scene that draws it. */
export const leagueArt = (ladder: LeagueLadder, tier: number) => {
  const t = leagueTier(tier);
  return t ? art[ladder][t.id] : undefined;
};

export function LeagueBadge({
  ladder,
  tier,
  size = 48,
  label = true,
  testID,
}: {
  ladder: LeagueLadder;
  /** The server's tier number. Anything but 1..7 renders nothing. */
  tier: unknown;
  size?: number;
  /** false when an adjacent text already names the tier. */
  label?: boolean;
  testID?: string;
}) {
  const t = leagueTier(tier);
  if (!t) return null;
  return (
    <Image
      testID={testID}
      source={art[ladder][t.id]}
      accessible={label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label ? `${t.name} ${ladder === "guild" ? "guild league" : "league"} badge` : undefined}
      importantForAccessibility={label ? "auto" : "no-hide-descendants"}
      resizeMode="contain"
      style={[{ width: size, height: size }, { imageRendering: "pixelated" } as object]}
    />
  );
}
