// Web: the browser's own time input (no native picker exists here).
import React from "react";
import { View } from "react-native";
import { AppText } from "../ui";
import { minutesToClock } from "./model";

export function TimeField({ label, minutes, onChange, testID }: { label: string; minutes: number; onChange: (minutes: number) => void; testID: string }) {
  return (
    <View testID={testID} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, paddingHorizontal: 16 }}>
      <AppText variant="rowLabel">{label}</AppText>
      {React.createElement("input", {
        type: "time",
        value: minutesToClock(minutes),
        "aria-label": `${label} time`,
        onChange: (event: { target: { value: string } }) => {
          const [h, m] = event.target.value.split(":").map(Number);
          if (Number.isInteger(h) && Number.isInteger(m)) onChange(h * 60 + m);
        },
      })}
    </View>
  );
}
