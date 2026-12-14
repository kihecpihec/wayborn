import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { AppText as T, color as c, palette, radius } from "../src/ui";
import { Emblem } from "../src/guild/parts";
import { miniUri } from "../src/avatar/spriteUris";
import { center } from "../src/competition/pieces";
export * from "../src/competition/pieces";
export function ResetMap({ reset, still }: { reset: boolean; still: boolean }) {
  const [visible, setVisible] = useState(!reset || !still);
  useEffect(() => {
    if (!reset || still) return;
    const timer = setTimeout(() => setVisible(false), 1200);
    return () => clearTimeout(timer);
  }, [reset, still]);
  return (
    <View style={{ height: 210, borderRadius: radius.card, overflow: "hidden" }}>
      <Image
        source={require("../assets/ui/map-style-pixel.png")}
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
        resizeMode="cover"
      />
      {visible &&
        [
          [24, 46, 104],
          [190, 18, 112],
          [118, 122, 92],
        ].map(([left, top, width], i) => (
          <View
            key={i}
            style={[
              {
                position: "absolute",
                left,
                top,
                width,
                height: 82,
                backgroundColor: [
                  palette.territoryGuildFill,
                  palette.territoryRivalFill,
                  palette.territoryMineFill,
                ][i],
                ...center,
              },
              {
                clipPath:
                  "polygon(0 26%,12% 26%,12% 10%,32% 10%,32% 0,74% 0,74% 12%,90% 12%,90% 34%,100% 34%,100% 80%,84% 80%,84% 92%,55% 92%,55% 100%,16% 100%,16% 80%,0 80%)",
              } as object,
            ]}
          >
            {i < 2 && <Emblem id={i ? "northgate" : "heron"} width={32} />}
          </View>
        ))}
      <Image
        accessibilityLabel="Your character"
        source={{ uri: miniUri({}) }}
        style={{ position: "absolute", top: 144, left: 147, width: 33, height: 38 }}
      />
      <View
        style={{
          position: "absolute",
          left: 12,
          top: 12,
          borderRadius: 20,
          paddingHorizontal: 12,
          paddingVertical: 8,
          backgroundColor: c.surfacePanel,
        }}
      >
        <T variant="chip">{reset ? (visible ? "Before reset" : "After reset") : "Season 1 · Final week"}</T>
      </View>
      <View
        style={{ position: "absolute", bottom: 0, right: 0, paddingHorizontal: 6, backgroundColor: c.surfacePanel }}
      >
        <T variant="caption">© OpenStreetMap contributors</T>
      </View>
    </View>
  );
}
