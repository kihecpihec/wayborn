// Block and report from any player menu. Both ask first, finish on the server and say so; nothing is assumed
// when the server cannot be reached.
import { useCallback, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { AppText, color, confirmAction, radius } from "../ui";
import { useSocial } from "./SocialProvider";
import { REPORT_REASONS } from "./parts";
import type { ReportReason } from "./types";

export function useSafety(onChanged?: () => void) {
  const { api } = useSocial();
  const [reporting, setReporting] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const block = useCallback(
    async (name: string) => {
      const ok = await confirmAction({
        title: `Block ${name}?`,
        message: "They disappear from your friends, search and feed, and can't see your shared activity. They are not told.",
        confirmLabel: "Block",
        cancelLabel: "Cancel",
        destructive: true,
      });
      if (!ok) return;
      const result = await api.block(name);
      if (result?.status !== "ok") {
        setMessage(result ? "Player unavailable. Nothing was blocked." : "Can't reach Wayborn. Nothing was blocked.");
        return;
      }
      setMessage(`${name} is blocked. You can undo this in Settings.`);
      onChanged?.();
    },
    [api, onChanged],
  );
  const sendReport = useCallback(
    async (reason: ReportReason) => {
      const name = reporting;
      setReporting(null);
      if (!name) return;
      const result = await api.report(name, reason);
      setMessage(result?.status === "ok" ? "Thanks. Your report was sent for review." : "Can't send the report right now. Try again later.");
    },
    [api, reporting],
  );
  const picker = (
    <Modal transparent visible={reporting !== null} animationType="fade" onRequestClose={() => setReporting(null)}>
      <Pressable style={styles.scrim} onPress={() => setReporting(null)} accessibilityLabel="Close report">
        <View style={styles.sheet} accessibilityViewIsModal>
          <AppText variant="cardTitle" style={styles.title} accessibilityRole="header">{`Report ${reporting ?? ""}`}</AppText>
          {REPORT_REASONS.map((item) => (
            <Pressable key={item.reason} accessibilityRole="button" style={styles.item} onPress={() => void sendReport(item.reason)}>
              <AppText variant="rowLabel">{item.label}</AppText>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" style={styles.item} onPress={() => setReporting(null)}>
            <AppText variant="rowLabel" tone="textSecondary">Cancel</AppText>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
  return { block, report: setReporting, picker, message };
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "#0a122466", justifyContent: "center", paddingHorizontal: 32 },
  sheet: { backgroundColor: color.surfaceSheet, borderRadius: radius.sheet / 1.5, overflow: "hidden", borderWidth: 1, borderColor: color.strokeSheet },
  title: { padding: 18, paddingBottom: 8 },
  item: { minHeight: 52, justifyContent: "center", paddingHorizontal: 20 },
});
