// A quiet-hours time row that opens the system time picker (replaces the 30-minute stepping of the first M6 pass).
// iOS: the row expands to the native spinner and saves when it is closed; Android: the system dialog saves on OK.
import { useState } from "react";
import { Platform, View } from "react-native";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { FactRow } from "../ui";
import { minutesToClock } from "./model";

const toDate = (minutes: number) => {
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
};

export function TimeField({ label, minutes, onChange, testID }: { label: string; minutes: number; onChange: (minutes: number) => void; testID: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(minutes);
  const ios = Platform.OS === "ios";
  const toggle = () => {
    if (ios && open && draft !== minutes) onChange(draft);
    setDraft(minutes);
    setOpen(!open);
  };
  const change = (event: DateTimePickerEvent, date?: Date) => {
    if (!ios) setOpen(false);
    if (event.type !== "set" || !date) return;
    const next = date.getHours() * 60 + date.getMinutes();
    if (ios) setDraft(next);
    else onChange(next);
  };
  return (
    <View testID={testID}>
      <FactRow role="button" label={label} value={minutesToClock(open && ios ? draft : minutes)} onPress={toggle} accessibilityHint={open ? "Closes the time picker" : "Opens the time picker"} />
      {open ? (
        <DateTimePicker value={toDate(ios ? draft : minutes)} mode="time" display={ios ? "spinner" : "default"} is24Hour minuteInterval={1} onChange={change} accessibilityLabel={`${label} time`} />
      ) : null}
    </View>
  );
}
