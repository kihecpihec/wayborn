// One frame of a sheet of pixel art: the whole sheet moves behind a window, so no frame ever loads late.
import { memo } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";

export const Sheet = memo(function Sheet({ source, frame, columns, frames, size, cell, left, top, shown = true }: {
  source: ImageSourcePropType; frame: number; columns: number; frames: number;
  /** A frame in drawn pixels, and the points of each. */
  size: { readonly width: number; readonly height: number }; cell: number;
  left: number; top: number; shown?: boolean;
}) {
  const [width, height] = [size.width * cell, size.height * cell];
  return (
    <View style={[{ position: "absolute", left, top, width, height, overflow: "hidden" }, !shown && { opacity: 0 }]}>
      <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors
        style={[{ width: width * columns, height: height * Math.ceil(frames / columns), transform: [{ translateX: -(frame % columns) * width }, { translateY: -Math.floor(frame / columns) * height }] }, { imageRendering: "pixelated" } as object]} />
    </View>
  );
});
