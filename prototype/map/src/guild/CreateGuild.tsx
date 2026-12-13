// Create guild (GLD-03) and, for the Leader, Edit guild (same form; the name is fixed after creation, D26 point 3).
// Custom emblem painting is not built: six original pixel emblems. The description is one line plus a counter, because the
// shared text field is single-line (reported as a deviation).
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, RaisedSurface, Segmented, TextField, color, haptics, radius } from "../ui";
import { OfflineNotice } from "../social/parts";
import { Emblem } from "./parts";
import { useGuild } from "./GuildProvider";
import { createMessage, EMBLEMS, MAX_DESCRIPTION, nameProblem, OFFLINE_NOTE } from "./model";
import type { EmblemId, JoinPolicy } from "./types";

export function CreateGuildScreen({ editing = false }: { editing?: boolean }) {
  const router = useRouter();
  const { api, state, status, refresh } = useGuild();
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

  if (!state && status === "offline") return <PushedScreen title={editing ? "Edit guild" : "Create guild"} testID="create-guild-screen" onBack={() => router.back()}><OfflineNotice what="guilds" retry={() => void refresh()} /></PushedScreen>;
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
    <PushedScreen title={editing ? "Edit guild" : "Raise your banner"} testID="create-guild-screen" onBack={() => router.back()}>
      <RaisedSurface style={styles.preview} accessibilityLabel="Guild preview">
        <Emblem id={emblem} width={64} />
        <View style={styles.previewText}>
          <AppText variant="sheetTitle" numberOfLines={1}>{name || "Your guild"}</AppText>
          <AppText variant="caption" tone="textSecondary" numberOfLines={2}>{description || "A short line about your guild"}</AppText>
        </View>
      </RaisedSurface>
      <View style={styles.rowHead}>
        <AppText variant="sectionHeader">Emblem</AppText>
        <AppText variant="caption" tone="textSecondary">6 original pixel emblems</AppText>
      </View>
      <View style={styles.emblems} accessibilityRole="radiogroup">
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
            <Emblem id={e.id} width={34} />
          </Pressable>
        ))}
      </View>
      <TextField
        label="Guild name"
        leadingIcon="shield"
        value={name}
        onChangeText={setName}
        editable={!editing}
        maxLength={24}
        autoCapitalize="words"
        autoCorrect={false}
        valid={!editing && available === "ok"}
        helper={editing ? { tone: "info", text: "A guild's name cannot be changed." } : helper}
        testID="guild-name"
      />
      <TextField
        label="Description"
        value={description}
        onChangeText={(t) => setDescription(t.slice(0, MAX_DESCRIPTION))}
        maxLength={MAX_DESCRIPTION}
        helper={{ tone: "info", text: `${description.length} / ${MAX_DESCRIPTION}` }}
        testID="guild-description"
      />
      <AppText variant="sectionHeader">Joining</AppText>
      <Segmented<JoinPolicy>
        label="Joining"
        value={policy}
        onChange={setPolicy}
        options={[{ value: "request", label: "By request" }, { value: "open", label: "Open to all" }]}
      />
      <AppText variant="caption" tone="textSecondary">{policy === "open" ? "Anyone can join at once, up to 30 members." : "A Leader or Officer approves each request. You can also invite friends."}</AppText>
      {error ? <AppText accessibilityLiveRegion="polite" tone="textDanger">{error}</AppText> : null}
      <Button variant="primary" label={editing ? "Save changes" : "Create guild"} icon="flag" disabled={!ready || busy || (!editing && state?.waitMs ? state.waitMs > 0 : false)} loading={busy} onPress={() => void submit()} testID="guild-create-submit" />
      <AppText variant="caption" tone="textSecondary">You can be in one guild at a time. After leaving you wait 24 hours before joining or starting another.</AppText>
    </PushedScreen>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: "row", alignItems: "center", gap: 16, padding: 16 },
  previewText: { flex: 1, gap: 4 },
  rowHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  emblems: { flexDirection: "row", justifyContent: "space-between" },
  emblem: { width: 52, height: 64, borderRadius: radius.tile, alignItems: "center", justifyContent: "center", backgroundColor: color.surfaceRaised, borderWidth: 2, borderColor: "transparent" },
  emblemOn: { borderColor: color.accent },
});
