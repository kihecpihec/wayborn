// Web: the browser's own time input (no native picker exists here), drawn as the value of a fact row (design/journeys 62).
import React from "react";
import { View } from "react-native";
import { FactRow, color, fontFamily } from "../ui";
import { minutesToClock } from "./model";

const input = {
  background: "transparent",
  border: "none",
  outline: "none",
  colorScheme: "dark",
  color: color.textPrimary,
  fontFamily: fontFamily.body800,
  fontSize: 15,
  textAlign: "right",
  padding: 0,
};

export function TimeField({ label, minutes, onChange, testID }: { label: string; minutes: number; onChange: (minutes: number) => void; testID: string }) {
  return (
    <View testID={testID}>
      <FactRow label={label}>
        {React.createElement("input", {
          type: "time",
          value: minutesToClock(minutes),
          "aria-label": `${label} time`,
          style: input,
          onChange: (event: { target: { value: string } }) => {
            const [h, m] = event.target.value.split(":").map(Number);
            if (Number.isInteger(h) && Number.isInteger(m)) onChange(h * 60 + m);
          },
        })}
      </FactRow>
    </View>
  );
}
