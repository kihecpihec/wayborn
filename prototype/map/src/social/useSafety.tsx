// Block and report from any player menu. Both ask first, finish on the server and say so; nothing is assumed
// when the server cannot be reached. Reporting is a full screen (design/journeys J03); blocking asks with the
// native alert (J04).
import { Redirect, useRouter } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, FlatRow, NavHeader, ScreenBackground, TextAction, confirmAction } from "../ui";
import { useSocial } from "./SocialProvider";
import { PlayerPortrait, REPORT_REASONS } from "./parts";
import type { Look, ReportReason } from "./types";

// Keep the target and feedback callback scoped to this account and out of route URLs.
type Reported = { name: string; look?: Look; notify: (message: string) => void };
const ReportContext = createContext<[Reported | null, Dispatch<SetStateAction<Reported | null>>] | null>(null);

export function ReportProvider({ children }: { children: ReactNode }) {
  const state = useState<Reported | null>(null);
  return <ReportContext.Provider value={state}>{children}</ReportContext.Provider>;
}

export function useSafety(onChanged?: () => void) {
  const { api } = useSocial();
  const router = useRouter();
  const [, setReporting] = useContext(ReportContext)!;
  const [message, setMessage] = useState("");
  /** `friend`: the player is a friend, so blocking also ends the friendship (blocks remove it on the server). */
  const block = useCallback(
    async (name: string, friend = false) => {
      const ok = await confirmAction({
        title: `Block ${name}?`,
        message: `${friend ? `${name} will be removed from your friends. ` : ""}Neither of you will be able to open the other’s profile.`,
        confirmLabel: "Block player",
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
  const report = useCallback((name: string, look?: Look) => {
    setReporting({ name, look, notify: setMessage });
    router.push("/report-player");
  }, [router, setReporting]);
  return { block, report, message };
}

export function ReportPlayerScreen() {
  const router = useRouter();
  const { api } = useSocial();
  const [pending, setReporting] = useContext(ReportContext)!;
  // Consume the target once. A later deep link must never reuse a dismissed report.
  const [reporting] = useState(pending);
  useEffect(() => {
    setReporting(current => current === reporting ? null : current);
  }, [reporting, setReporting]);
  if (!reporting) return <Redirect href="/" />;

  const close = () => router.back();
  const sendReport = async (reason: ReportReason) => {
    close();
    const result = await api.report(reporting.name, reason);
    reporting.notify(result?.status === "ok" ? "Thanks. Your report was sent for review." : "Can't send the report right now. Try again later.");
  };
  return (
    <ScreenBackground>
      <SafeAreaView style={styles.safe} edges={["top", "left", "right", "bottom"]} testID="report-screen">
        <NavHeader title="Report player" onBack={close} />
        <View style={styles.body}>
          {reporting.look !== undefined ? (
            <View style={styles.portrait}>
              <PlayerPortrait look={reporting.look} size={72} />
            </View>
          ) : null}
          <AppText variant="reportTitle" align="center" accessibilityRole="header" style={styles.title}>
            {`Report ${reporting.name}`}
          </AppText>
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.line}>
            Choose a reason for your report.
          </AppText>
          <View style={styles.reasons}>
            {REPORT_REASONS.map((item) => (
              <FlatRow key={item.reason} ruled height={68} icon={item.icon} title={item.label} onPress={() => void sendReport(item.reason)} />
            ))}
          </View>
          <View style={styles.cancel}>
            <TextAction label="Cancel" tone="textPrimary" onPress={close} />
          </View>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

// design/journeys J03: the portrait 41 under the header, the name 22 under it, the line 14 under that, the reasons
// 42 lower; "Cancel" 33 above the home indicator.
const styles = StyleSheet.create({
  safe: { flex: 1 },
  // Content starts 13 under the header, as on every pushed screen.
  body: { flex: 1, paddingTop: 13, paddingHorizontal: 20 },
  portrait: { alignSelf: "center", marginTop: 41 },
  title: { marginTop: 22, lineHeight: 42 },
  line: { marginTop: 14, lineHeight: 38 },
  reasons: { marginTop: 42 },
  cancel: { marginTop: "auto", minHeight: 44, alignItems: "center", justifyContent: "center", marginBottom: 33 },
});
