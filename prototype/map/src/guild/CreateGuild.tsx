// The banner workshop (design/places guild 26 to 28): create a guild and, for the Leader, edit it with the same form; the
// name is fixed after creation (D26 point 3). The banner on the frame shows the chosen emblem. The description is one line.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { PushedScreen } from "../navigation/TabScreen";
import { FireMessage } from "../activity/FireMessage";
import { PlaceNavHeader, PlaceScreen, UnderScene } from "../places/PlaceScreen";
import { AppText, Button, Segmented, TextField, LoadingText, Tap, color, haptics, placeThemes } from "../ui";
import { Emblem } from "./parts";
import { useGuild } from "./GuildProvider";
import { createMessage, EMBLEMS, MAX_DESCRIPTION, nameProblem, OFFLINE_NOTE } from "./model";
import { UNDER, guildGround, workshopArt } from "./scenes";
import type { EmblemId, JoinPolicy } from "./types";

export function CreateGuildScreen({ editing = false }: { editing?: boolean }) {
  const router = useRouter();
  const { state, status, refresh } = useGuild();
  const title = editing ? "Edit guild" : "Create guild";
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));
  if (!state && status === "offline")
    return (
      <PushedScreen place="hall" title={title} testID="create-guild-screen" onBack={back}>
        <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load guilds." style={{ marginHorizontal: -20 }} action={<Button icon="retry" label="Try again" onPress={() => void refresh()} />} />
      </PushedScreen>
    );
  // Opened before the guild has loaded (a cold start or a deep link): fill the form only once it arrives.
  if (editing && !state?.guild) return <PushedScreen place="hall" title={title} testID="create-guild-screen" onBack={back}><LoadingText /></PushedScreen>;
  return <GuildForm key={editing ? state?.guild?.id : "new"} editing={editing} />;
}

function GuildForm({ editing }: { editing: boolean }) {
  const router = useRouter();
  const openTab = useOpenTab();
  const { api, state, refresh } = useGuild();
  const current = state?.guild;
  const title = editing ? "Edit guild" : "Create guild";
  const back = () => (router.canGoBack() ? router.back() : router.replace("/guild"));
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
        return back();
      }
      return setError(result ? "Check the description and try again." : OFFLINE_NOTE);
    }
    const result = await api.create(name, description.trim(), emblem, policy);
    setBusy(false);
    if (!result) return setError(OFFLINE_NOTE);
    if (result.status === "ok") {
      haptics.confirmed();
      await refresh();
      return openTab("/guild");
    }
    if (result.status === "taken") setChecked({ name, status: "taken" });
    setError(createMessage(result.status, result.waitMs));
  };

  const wait = !editing && !!state && state.waitMs > 0;
  return (
    <PlaceScreen testID="create-guild-screen" place="hall" headerPlace="hall" ground={guildGround} art={workshopArt(emblem)} header={<PlaceNavHeader title={title} onBack={back} />}>
      {(bottom) => (
        <UnderScene from={UNDER.workshop} headerEnd={100} bottom={bottom}>
          <View style={styles.emblems} accessibilityRole="radiogroup" accessibilityLabel="Emblem">
            {EMBLEMS.map((e) => {
              const on = emblem === e.id;
              return (
                <Tap key={e.id} press="control" testID={`emblem-${e.id}`} accessibilityRole="radio" accessibilityState={{ checked: on, selected: on }} aria-checked={on} accessibilityLabel={`${e.label} emblem`}
                  onPress={() => {
                    haptics.selection();
                    setEmblem(e.id);
                  }}
                  style={[styles.emblem, on && styles.emblemOn]}>
                  <Emblem id={e.id} width={32} />
                </Tap>
              );
            })}
          </View>
          <View style={styles.label}>
            <AppText variant="rowTitle" tone="textSecondary">Guild name</AppText>
            {editing ? <AppText variant="noteLine" tone="textSecondary">Can’t be changed</AppText> : null}
          </View>
          <TextField
            label="Guild name"
            hideLabel
            value={name}
            onChangeText={setName}
            editable={!editing}
            fixed={editing}
            errorIcon
            maxLength={24}
            autoCapitalize="words"
            autoCorrect={false}
            valid={!editing && available === "ok"}
            helper={!editing && helper.tone !== "info" ? helper : undefined}
            testID="guild-name"
          />
          <View style={styles.label}><AppText variant="rowTitle" tone="textSecondary">Description</AppText></View>
          <TextField
            label="Description"
            hideLabel
            value={description}
            onChangeText={(t) => setDescription(t.slice(0, MAX_DESCRIPTION))}
            maxLength={MAX_DESCRIPTION}
            testID="guild-description"
          />
          <View style={styles.label}><AppText variant="rowTitle" tone="textSecondary">Joining</AppText></View>
          <Segmented<JoinPolicy>
            label="Joining"
            value={policy}
            onChange={setPolicy}
            options={[{ value: "request", label: "By request" }, { value: "open", label: "Open to all" }]}
          />
          {error && error !== helper.text ? <AppText accessibilityLiveRegion="polite" tone="textDanger" style={styles.error}>{error}</AppText> : null}
          <Button waiting label={editing ? "Save changes" : "Create guild"} icon="flag" disabled={!ready || wait} loading={busy} onPress={() => void submit()} testID="guild-create-submit" style={styles.action} />
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

// The frame's y: the emblems 284 (52 x 54), the name's label 352 and its field 378, 48 high; 26 between a field and the next label.
const styles = StyleSheet.create({
  emblems: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  emblem: { width: 52, height: 54, borderRadius: 13, borderWidth: 2, borderColor: placeThemes.hall.surface, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.hall.surface },
  emblemOn: { backgroundColor: placeThemes.hall.button, borderColor: color.accent },
  label: { minHeight: 21, marginTop: 12, marginBottom: 5, paddingHorizontal: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  error: { marginTop: 12 },
  action: { marginTop: 24 },
});
