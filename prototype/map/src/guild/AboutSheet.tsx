// Guild options 02, 06, 14, 15: the Guild tab's "…" opens one sheet over Members or Territory with the guild's line, who
// travels how, how joining works and the actions the viewer's role allows. Members and Territory stay on the tab, so
// the sheet never repeats them. The server enforces every action.
import { StyleSheet, View } from "react-native";
import { ActionSheet, AppText, Figures, InfoNotice, color, type SheetAction } from "../ui";
import type { GuildRole, GuildView } from "./types";

const SPECS = [["walker", "Walkers", "Walker"], ["runner", "Runners", "Runner"], ["cyclist", "Cyclists", "Cyclist"]] as const;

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
  const policy = g.policy === "open" ? "Open to all. Anyone can join right away." : "By request. A leader or officer reviews each request.";
  return (
    <ActionSheet
      title={`About ${g.name}`}
      open={open}
      onClose={onClose}
      testID="guild-about-sheet"
      actions={actions}
      closeLabel="Done"
      rowsStyle={styles.rows}
      closeStyle={handOver ? styles.doneAfterNote : styles.done}
      footer={handOver ? (
        <View style={styles.note}>
          <AppText variant="introNote" tone="textSecondary" align="center">To leave, open a member’s menu and choose Make Leader.</AppText>
        </View>
      ) : undefined}
    >
      <AppText variant="guildMotto" tone="textSecondary" align="center" numberOfLines={2} style={styles.motto}>{g.description || "No description yet."}</AppText>
      <View style={styles.mix}>
        <Figures items={SPECS.map(([key, many, one]) => ({ value: String(g.mix[key]), label: g.mix[key] === 1 ? one : many }))} />
      </View>
      <View style={styles.policy}>
        <InfoNotice icon="shieldCheck" iconColor={color.info} minHeight={65} text={policy} textStyle={styles.policyText} />
      </View>
    </ActionSheet>
  );
}

// From the sheet's top (Guild options 02 and 06): the title at 34 (39 tall), the guild's line 73 (27), the mix 113, the
// notice 192 (65 tall, 354 wide), rows from 270 (61 apart), then Done; a leader's note 10 under the last row (47 tall).
const styles = StyleSheet.create({
  motto: { lineHeight: 27 },
  mix: { marginTop: 13, height: 79, marginHorizontal: -4 },
  policy: { marginHorizontal: -2 },
  policyText: { maxWidth: 270 },
  rows: { marginTop: 13 },
  done: { marginTop: 28 },
  note: { marginTop: 10, minHeight: 47, marginHorizontal: 8, justifyContent: "center" },
  doneAfterNote: { marginTop: 3 },
});
