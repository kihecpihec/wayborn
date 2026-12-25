// The pixel stage with the character and the "On map" tile (COS-01, COS-04): the shared showcase (backdrop,
// effects, wearer) with the screen's chips on top.
import { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { Palettes } from "../avatar/character";
import type { Wearing } from "../avatar/sprites";
import { MiniCharacter } from "../avatar/Character";
import { BODY } from "../avatar/person";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { AppText, AvatarWorldPresence, Capsule, color, type IconName } from "../ui";

// Geometry of the COS-01 stage (VNqMN), the COS-04 try-on stage (X9BuA) and the B01 picker stage.
const stages = {
  wardrobe: { height: 290, inset: 46, cell: 186 / BODY.height },
  detail: { height: 218, inset: 27, cell: 171 / BODY.height },
  picker: { height: 214, inset: 29, cell: 162 / BODY.height },
};

export function AvatarStage({
  look,
  backdrop,
  bareHead = false,
  stage = "wardrobe",
  chip,
  entrance,
  replay,
  children,
}: {
  look: Wearing & { palettes?: Palettes };
  /** The subject's saved or previewed backdrop: never the viewer's on another player's character. */
  backdrop?: string | null;
  /** Appearance (COS-05 to COS-07) shows the head bare so hair and face can be judged; the map tile still wears the head item. */
  bareHead?: boolean;
  stage?: keyof typeof stages;
  /** Only a state worth noticing (preview, unsaved, just saved); the normal saved state shows none. */
  chip?: { label: string; icon?: IconName; tone?: "gold" | "glass" | "accent" | "success" } | null;
  entrance?: string | null;
  replay?: number;
  children?: ReactNode;
}) {
  const { height, inset, cell } = stages[stage];
  return (
    <CharacterShowcase
      look={look}
      backdrop={backdrop}
      height={height}
      footInset={inset}
      cell={cell}
      bareHead={bareHead}
      entrance={entrance}
      replay={replay}
    >
      {chip ? <Capsule tone={chip.tone ?? "gold"} label={chip.label} icon={chip.icon} testID="stage-chip" style={styles.chip} /> : null}
      <View style={styles.onMap} accessible accessibilityRole="image" accessibilityLabel="On map">
        <AvatarWorldPresence decorative><MiniCharacter look={look} width={33} /></AvatarWorldPresence>
        <AppText variant="captionStrong" tone="textSecondary" chrome>
          On map
        </AppText>
      </View>
      {children}
    </CharacterShowcase>
  );
}

const styles = StyleSheet.create({
  chip: { position: "absolute", left: 12, top: 12 },
  onMap: {
    position: "absolute",
    right: 12,
    top: 12,
    width: 62,
    alignItems: "center",
    paddingBottom: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: color.strokeSheet,
    backgroundColor: color.surfaceGlass,
  },
});
