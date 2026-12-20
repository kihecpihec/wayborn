// Create guild (GLD-03, design/journeys U04) and, for the Leader, Edit guild (U05: the same form; the name is fixed after
// creation, D26 point 3). Six original pixel emblems. The description is one line, as the shared text field is single-line.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Segmented, TextField, color, haptics } from "../ui";
import { OfflineNotice } from "../social/parts";
import { Emblem } from "./parts";
import { useGuild } from "./GuildProvider";
import { createMessage, EMBLEMS, MAX_DESCRIPTION, nameProblem, OFFLINE_NOTE } from "./model";
import type { EmblemId, JoinPolicy } from "./types";

export function CreateGuildScreen({ editing = false }: { editing?: boolean }) {
  const router = useRouter();
  const { state, status, refresh } = useGuild();
  const title = editing ? "Edit guild" : "Create guild";
  if (!state && status === "offline") return <PushedScreen title={title} testID="create-guild-screen" onBack={() => router.back()}><OfflineNotice what="guilds" retry={() => void refresh()} /></PushedScreen>;
  // Opened before the guild has loaded (a cold start or a deep link): fill the form only once it arrives.
  if (editing && !state?.guild) return <PushedScreen title={title} testID="create-guild-screen" onBack={() => router.back()}><AppText tone="textSecondary">Loading…</AppText></PushedScreen>;
  return <GuildForm key={editing ? state?.guild?.id : "new"} editing={editing} />;
}

function GuildForm({ editing }: { editing: boolean }) {
  const router = useRouter();
  const { api, state, refresh } = useGuild();
  const current = state?.guild;
  const [name, setName] = useState(editing ? (current?.name ?? "") : "");
  const [description, setDescription] = useState(editing ? (current?.description ?? "") : "");
  const [emblem, setEmblem] = useState<EmblemId>(editing ? (current?.emblem ?? "heron") : "heron");
  const [policy, setPolicy] = useState<JoinPolicy>(editing ? (current?.policy ?? "request") : "request");
  // The last answer, tied to the name it was for: a changed name is "unknown" until the next answer.
  const [checked, setChecked] = useState<{ name: string; status: "ok" | "taken" | "invalid" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const problem = nameProblem(name);
  useEffect(() => {
    if (editing || name.length < 3 || problem) return;
    const timer = setTimeout(() => void api.nameCheck(name).then((r) => r && setChecked({ name, status: r.status })), 400);
    return () => clearTimeout(timer);
  }, [api, editing, name, problem]);
  const available = checked && checked.name === name ? checked.status : "unknown";

  const ready = editing ? true : name.length >= 3 && !problem && available !== "taken" && available !== "invalid";
  const helper = problem
    ? { tone: "error" as const, text: problem }
    : available === "ok"
      ? { tone: "success" as const, text: `${name} is available` }
      : available === "taken"
        ? { tone: "error" as const, text: "That name is taken. Try another." }
        : { tone: "info" as const, text: "3 to 24 characters. Fixed after creation." };

  const submit = async () => {
    setBusy(true);
    setError("");
    if (editing) {
      const result = await api.edit(description.trim(), emblem, policy);
      setBusy(false);
      if (result?.status === "ok") {
        haptics.confirmed();
        await refresh();
        return router.back();
      }
      return setError(result ? "Check the description and try again." : OFFLINE_NOTE);
    }
    const result = await api.create(name, description.trim(), emblem, policy);
    setBusy(false);
    if (!result) return setError(OFFLINE_NOTE);
    if (result.status === "ok") {
      haptics.confirmed();
      await refresh();
      return router.replace("/guild");
    }
    if (result.status === "taken") setChecked({ name, status: "taken" });
    setError(createMessage(result.status, result.waitMs));
  };

  return (
    <PushedScreen title={editing ? "Edit guild" : "Create guild"} testID="create-guild-screen" onBack={() => router.back()}>
      <View style={styles.crest} accessible accessibilityRole="image" accessibilityLabel={`${EMBLEMS.find((e) => e.id === emblem)?.label ?? ""} emblem`}>
        <Emblem id={emblem} width={(92 * 16) / 19} />
      </View>
      <View style={styles.emblems} accessibilityRole="radiogroup" accessibilityLabel="Emblem">
        {EMBLEMS.map((e) => (
          <Pressable
            key={e.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: emblem === e.id }}
            accessibilityLabel={`${e.label} emblem`}
            onPress={() => {
              haptics.selection();
              setEmblem(e.id);
            }}
            style={[styles.emblem, emblem === e.id && styles.emblemOn]}
            testID={`emblem-${e.id}`}
          >
            <Emblem id={e.id} width={(36 * 16) / 19} />
          </Pressable>
        ))}
      </View>
      <View style={styles.name}>
        {editing ? (
          // design/journeys U05: "Guild name | Fixed"; a guild's name cannot change (D26 point 3).
          <View style={styles.fixed} accessible accessibilityLabel="Guild name, fixed">
            <AppText variant="fieldTitle" tone="textSecondary">Guild name</AppText>
            <View style={styles.fixedRule} />
            <AppText variant="fieldTitle" tone="textSecondary">Fixed</AppText>
          </View>
        ) : null}
        <TextField
          label="Guild name"
          hideLabel={editing}
          value={name}
          onChangeText={setName}
          editable={!editing}
          fixed={editing}
          maxLength={24}
          autoCapitalize="words"
          autoCorrect={false}
          valid={!editing && available === "ok"}
          helper={!editing && helper.tone === "error" ? helper : undefined}
          testID="guild-name"
        />
      </View>
      <View style={styles.description}>
        <TextField
          label="Description"
          value={description}
          onChangeText={(t) => setDescription(t.slice(0, MAX_DESCRIPTION))}
          maxLength={MAX_DESCRIPTION}
          testID="guild-description"
        />
      </View>
      <AppText variant="rowTitle" tone="textSecondary" style={styles.joining}>Joining</AppText>
      <Segmented<JoinPolicy>
        label="Joining"
        value={policy}
        onChange={setPolicy}
        options={[{ value: "request", label: "By request" }, { value: "open", label: "Open to all" }]}
      />
      {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
      <View style={styles.action}>
        <Button variant="primary" label={editing ? "Save changes" : "Create guild"} icon="flag" disabled={!ready || busy || (!editing && state?.waitMs ? state.waitMs > 0 : false)} loading={busy} onPress={() => void submit()} testID="guild-create-submit" />
      </View>
    </PushedScreen>
  );
}

// design/journeys U04, U05 (screen y): the chosen crest at 120 (92 tall), the six emblems 239 (52 × 54, 7 apart), the
// name label 326 and its field 356, the description 435, "Joining" 549, the switch 589 and the action 735.
const styles = StyleSheet.create({
  crest: { alignItems: "center", marginTop: 9 },
  emblems: { flexDirection: "row", gap: 7, marginTop: 17 },
  emblem: { width: 52, height: 54, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceRaised },
  emblemOn: { backgroundColor: color.surfaceSelected },
  name: { marginTop: 21 },
  fixed: { flexDirection: "row", alignItems: "center", marginLeft: 3, marginBottom: 8 },
  fixedRule: { width: 1, height: 14, marginHorizontal: 10, backgroundColor: color.textSecondary, opacity: 0.52 },
  description: { marginTop: 15 },
  joining: { marginTop: 20, marginLeft: 3, lineHeight: 30 },
  action: { marginTop: "auto", marginBottom: -3, paddingTop: 12 },
});
