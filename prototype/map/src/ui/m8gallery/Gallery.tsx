// Development-only M8 design gallery (mounted only when __DEV__ and EXPO_PUBLIC_M8_GALLERY=1).
// Review: EXPO_PUBLIC_M8_GALLERY=1 npx expo start --web --port 8093, then open http://127.0.0.1:8093
// Add ?frame=<id> to open one frame, &bare=1 for the phone screen only (used by the screenshot spec).
import React, { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { AppText, color } from "../index";
import { frames } from "./frames";

function param(name: string) {
  return Platform.OS === "web" && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get(name) : null;
}

export default function Gallery() {
  const [id, setId] = useState(param("frame") ?? frames[0].id);
  const bare = param("bare") === "1";
  const frame = frames.find((x) => x.id === id) ?? frames[0];
  const go = (next: string) => { setId(next); if (Platform.OS === "web") window.history.replaceState(null, "", `?frame=${next}`); };
  const phone = <View style={[s.phone, bare && s.bare]} testID="m8-frame">{frame.render(go)}</View>;
  if (bare) return phone;
  const groups = [...new Set(frames.map((x) => x.group))];
  return (
    <View style={s.root}>
      <ScrollView style={s.list} contentContainerStyle={{ padding: 16, gap: 6 }}>
        <AppText variant="title">M8 design gallery</AppText>
        <AppText variant="caption" tone="textSecondary">Development only. Synthetic data. Not production UI.</AppText>
        {groups.map((g) => (
          <View key={g} style={{ gap: 4, marginTop: 10 }}>
            <AppText variant="sectionLabel" tone="textSecondary">{g}</AppText>
            {frames.filter((x) => x.group === g).map((x) => (
              <Pressable key={x.id} onPress={() => go(x.id)} accessibilityRole="button" style={[s.item, x.id === frame.id && s.itemOn]}>
                <AppText variant="rowLabel">{x.title}</AppText>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={s.stage}>
        {phone}
        <AppText variant="caption" tone="textSecondary" style={{ marginTop: 10, maxWidth: 390 }}>{frame.id}: {frame.note}</AppText>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, flexDirection: "row", backgroundColor: "#0a1224" },
  list: { width: 280, borderRightWidth: 1, borderRightColor: color.separator },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  phone: { width: 390, height: 844, borderRadius: 36, overflow: "hidden", backgroundColor: color.background, borderWidth: 1, borderColor: color.strokeCard },
  bare: { borderRadius: 0, borderWidth: 0 },
  item: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10 },
  itemOn: { backgroundColor: color.accentTint },
});
