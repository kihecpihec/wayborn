// About your guild (design/places guild 09, 10): one sheet over the hall with the guild's line, who travels how, how joining
// works and the actions your role allows. The server enforces every action.
import { StyleSheet, View } from "react-native";
import { ActionSheet, AppText, type SheetAction } from "../ui";
import { DoorNote, Totals, travelMix } from "./GuildDetail";
import type { GuildRole, GuildView } from "./types";

export function GuildAboutSheet({ view, role, open, onClose, onEdit, onReport, onLeave, onDisband }: {
  view: Extract<GuildView, { status: "ok" }>;
  role: GuildRole;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onReport: () => void;
  onLeave: () => void;
  onDisband: () => void;
}) {
  const g = view.guild;
  const leader = role === "leader";
  // A leader with other members hands leadership over first (the server answers transfer_first); a leader alone can leave.
  const handOver = leader && g.members > 1;
  const actions: SheetAction[] = [
    ...(leader ? [{ label: "Edit guild", icon: "settings" as const, onPress: onEdit, testID: "guild-edit" }] : []),
    { label: "Report guild", icon: "flag", onPress: onReport, testID: "guild-report" },
    ...(handOver ? [] : [{ label: "Leave guild", icon: "signOut" as const, destructive: true, onPress: onLeave, testID: "guild-leave" }]),
    ...(leader ? [{ label: "Disband guild", icon: "trash" as const, destructive: true, onPress: onDisband, testID: "guild-disband" }] : []),
  ];
  const everyone = g.policy === "open";
  return (
    <ActionSheet title={`About ${g.name}`} open={open} onClose={onClose} testID="guild-about-sheet" actions={actions} closeLabel="Done"
      footer={handOver ? (
        <View style={styles.note}>
          <AppText variant="adventureWhen" tone="textSecondary" align="center" style={styles.noteText}>To leave, open a member’s options and choose Make Leader.</AppText>
        </View>
      ) : undefined}>
      <AppText variant="placeLine" tone="textSecondary" align="center" numberOfLines={2} style={styles.motto}>{g.description || "No description yet."}</AppText>
      <Totals items={travelMix(g)} />
      <DoorNote icon={everyone ? "doorOpen" : "shieldCheck"} title={everyone ? "Open to all" : "By request"}
        line={everyone ? "Anyone can join right away." : "A leader or officer reviews each request."} style={styles.joining} />
    </ActionSheet>
  );
}

// From the sheet's top: the guild's line 70, who travels how 102, how joining works 162 (60 high), rows from 238.
const styles = StyleSheet.create({
  motto: { marginTop: 1 },
  joining: { marginTop: 14, minHeight: 60 },
  note: { alignItems: "center", marginTop: 10 },
  noteText: { maxWidth: 250 },
});
