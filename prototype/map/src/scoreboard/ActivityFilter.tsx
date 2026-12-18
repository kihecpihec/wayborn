import { useState } from "react";
import { ActionSheetIOS, Platform, Pressable, View } from "react-native";
import { AppText, Icon, color, radius } from "../ui";
import type { ActivityMode } from "../activityMode";

export type Filter = "all" | ActivityMode;
const labels = { all: "All activities", walk: "Walk", run: "Run", cycle: "Cycle" };
const modes = Object.keys(labels) as Filter[];

export function ActivityFilter({ value, select }: { value: Filter; select: (mode: Filter) => void }) {
  const [open, setOpen] = useState(false);
  const show = () => {
    if (Platform.OS !== "ios") return setOpen(!open);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: [...modes.map((m) => labels[m]), "Cancel"],
        cancelButtonIndex: modes.length,
      },
      (i) => {
        if (modes[i]) select(modes[i]);
      },
    );
  };
  return (
    <View style={{ alignItems: "flex-end" }}>
      <Pressable
        testID="standings-filter"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={show}
        style={{
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 12,
          borderRadius: 22,
          backgroundColor: color.surfaceRaised,
        }}
      >
        <AppText variant="captionStrong">{labels[value]}</AppText>
        <Icon name="chevronUpDown" size={16} color={color.accent} />
      </Pressable>
      {open && (
        <View style={{ backgroundColor: color.surfaceRaised, borderRadius: radius.card, marginTop: 4 }}>
          {modes.map((m) => (
            <Pressable
              key={m}
              accessibilityRole="radio"
              accessibilityState={{ checked: m === value }}
              onPress={() => {
                setOpen(false);
                select(m);
              }}
              style={{ minHeight: 44, width: 160, justifyContent: "center", paddingHorizontal: 16 }}
            >
              <AppText tone={m === value ? "textAccent" : "textPrimary"}>{labels[m]}</AppText>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
