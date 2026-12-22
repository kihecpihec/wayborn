// The unicorn in a scene: beside the character (design/pets 02, 03) or alone (01, 04, 05).
import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from "react-native";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { Icon, color } from "../ui";
import { petSize, petUri, type PetArt } from "./art";

const pixelated = { imageRendering: "pixelated" } as object;

/** One still at `cell` points per art pixel. Decorative unless it has a label. */
export function PetImage({ art, cell, off, label, style }: { art: PetArt; cell: number; off?: boolean; label?: string; style?: StyleProp<ImageStyle> }) {
  const { width, height } = petSize(art);
  return (
    <Image
      source={{ uri: petUri(art, { off, scale: 12 }) }}
      resizeMode="stretch"
      accessible={!!label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? "yes" : "no"}
      accessibilityIgnoresInvertColors
      style={[{ width: width * cell, height: height * cell }, pixelated, style]}
    />
  );
}

/** design/pets 01, 04, 05: the unicorn alone on the player's own scene, 6 pt a pixel in a 390 pt scene. */
export function PetHero({ backdrop, locked = false }: { backdrop: string; locked?: boolean }) {
  return (
    <SceneShowcase bleed look={{ head: "gold_cap", outfit: "trail_jacket", pack: "daypack" }} backdrop={backdrop} wearer={false} dim={false}>
      <View style={styles.hero}>
        <View style={styles.shadow} />
        <PetImage art="big" cell={6} off={locked} label={locked ? "Unicorn, locked" : "Your unicorn"} />
        {locked ? (
          <View style={styles.lock}>
            <Icon name="lock" size={22} color={color.accent} />
          </View>
        ) : null}
      </View>
    </SceneShowcase>
  );
}

const styles = StyleSheet.create({
  // From the bottom of the 243.75 pt scene: the hooves at 27.75, the shadow 203 to 219.
  hero: { position: "absolute", left: 0, right: 0, bottom: "11.4%", alignItems: "center" },
  shadow: { position: "absolute", bottom: -3, width: 134, height: 16, borderRadius: "50%", backgroundColor: "#0a12248c" },
  lock: { position: "absolute", top: 59, width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: color.background },
});
