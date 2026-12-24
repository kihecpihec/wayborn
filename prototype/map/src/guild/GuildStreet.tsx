// The guild street (design/places guild 15 to 20): finding a guild, invitations, requests and the wait after leaving. Each
// of the first four guilds in the list has a house.
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { FireMessage } from "../activity/FireMessage";
import { PlaceScreen, PlaceTabHeader, UnderScene } from "../places/PlaceScreen";
import { AppText, Appear, Button, FlatRow, Icon, LoadingText, Tap, TextAction, TextField, haptics, placeThemes, places, usePlaceTheme } from "../ui";
import { useGuild } from "./GuildProvider";
import { guildFacts, joinMessage, waitText, OFFLINE_NOTE } from "./model";
import { Emblem, StaleNote } from "./parts";
import { UNDER, guildGround, streetArt } from "./scenes";
import type { DiscoverHit, GuildState, Sort } from "./types";

const SORTS = [{ value: "near", label: "Near you", flex: 122 }, { value: "active", label: "Most active", flex: 122 }, { value: "new", label: "New", flex: 96 }] as const;

export function GuildStreet({ state, offline }: { state: GuildState; offline: boolean }) {
  const router = useRouter();
  const { api, refresh } = useGuild();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("near");
  const [found, setFound] = useState<{ hits: DiscoverHit[]; query: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const rows = await api.discover(query.trim(), sort);
    setFailed(rows === null);
    if (rows) setFound({ hits: rows, query: query.trim() });
  }, [api, query, sort]);
  useEffect(() => {
    // Search waits for a pause in typing.
    const timer = setTimeout(() => void load(), query ? 350 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const waiting = state.waitMs > 0;
  const answer = async (inviteId: string, accept: boolean) => {
    setBusy(inviteId);
    const result = await api.respondInvite(inviteId, accept);
    setBusy(null);
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "joined") haptics.confirmed();
    else if (result.status !== "declined") setNote(joinMessage(result.status as never, state.waitMs));
    else setNote("");
    void refresh();
  };
  const cancel = async (requestId: string) => {
    setNote((await api.cancelRequest(requestId)) ? "" : OFFLINE_NOTE);
    void refresh();
    void load();
  };
  const create = () => router.push("/guild/create");
  const open = (id: string) => router.push({ pathname: "/guild/[id]", params: { id } });

  const unreachable = failed && !found;
  const none = !!found && !found.hits.length;
  // A guild you asked is above the list already; a search still finds it.
  const asked = new Set(state.pending.map(({ guild }) => guild.id));
  const rows = (found?.hits ?? []).filter(({ id }) => query || !asked.has(id));
  return (
    <PlaceScreen testID="guild-screen" place="hall" headerPlace="hall" ground={guildGround} contentKey="street"
      art={unreachable ? streetArt("fog") : none ? streetArt("plot") : streetArt(waiting ? "night" : "day", found?.hits.map(({ emblem }) => emblem))}
      header={<PlaceTabHeader title="Guilds" accessory={<Create disabled={waiting} onPress={create} />} />}>
      {(bottom) => (
        <UnderScene from={UNDER.street} headerEnd={100} bottom={bottom}>
          {unreachable ? (
            <FireMessage title="Can’t reach Wayborn" line="Connect to the internet to load guilds." style={styles.message}
              action={<Button icon="retry" label="Try again" onPress={() => { void refresh(); void load(); }} />} />
          ) : (
            <View style={styles.blocks}>
              {offline || failed ? <StaleNote retry={() => { void refresh(); void load(); }} /> : null}
              {note ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note}</AppText> : null}
              {waiting ? (
                <Card testID="guild-wait" label={`Waiting period. You can join or create a guild in ${waitText(state.waitMs)}.`}
                  mark={<Icon name="hourglass" size={24} color={placeThemes.hall.icon} />} title="Waiting period" line={`You can join or create a guild in ${waitText(state.waitMs)}.`} />
              ) : null}
              {state.invites.map(({ inviteId, guild, by }) => (
                <Invitation key={inviteId} title={`${by ?? "A friend"} invited you to ${guild.name}`} detail={guildFacts(guild)} emblem={<Emblem id={guild.emblem} width={37} />}
                  label={`View ${guild.name}`} onOpen={() => open(guild.id)} blocked={waiting} busy={busy === inviteId}
                  onAccept={() => void answer(inviteId, true)} onDecline={() => void answer(inviteId, false)} />
              ))}
              {state.pending.map(({ requestId, guild }) => (
                <Card key={requestId} testID="guild-pending" mark={<Emblem id={guild.emblem} width={37} />} title={`Request sent to ${guild.name}`} line="A Leader or Officer will answer."
                  action={<TextAction label="Cancel" accessibilityLabel={`Cancel request to ${guild.name}`} onPress={() => void cancel(requestId)} />} />
              ))}
              <View>
                <TextField label="Search guilds" hideLabel leadingIcon="search" placeholder="Search guilds" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} maxLength={24} testID="guild-search" />
                {none ? null : <Order sort={sort} onChange={setSort} />}
                {none ? (
                  <FireMessage title={found.query ? "No guild with that name" : "No guilds yet"} style={styles.message}
                    line={found.query ? "Check the spelling or start a guild of your own." : "Be the first: start a guild and invite your friends."}
                    action={waiting ? undefined : <Button icon="add" label="Create guild" onPress={create} />} />
                ) : found ? (
                  <Appear key={found.query} style={styles.rows}>
                    {rows.map((guild, i) => (
                      <FlatRow key={guild.id} testID={`guild-row-${guild.name}`} ruled small height={64} ruleInset={53} rule={i < rows.length - 1}
                        leading={<Emblem id={guild.emblem} width={37} />} title={guild.name} detail={[...guildFacts(guild), ...(guild.requested ? ["Request sent"] : [])].join("  ·  ")}
                        accessibilityLabel={`${guild.name}, ${guildFacts(guild).join(", ")}${guild.requested ? ", request sent" : ""}`} onPress={() => open(guild.id)} />
                    ))}
                  </Appear>
                ) : <View style={styles.loading}><LoadingText /></View>}
              </View>
            </View>
          )}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

function Create({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  const place = usePlaceTheme()!;
  return (
    <Tap testID="create-guild" press="control" accessibilityRole="button" accessibilityLabel="Create guild" accessibilityState={{ disabled }} disabled={disabled}
      onPress={() => {
        haptics.selection();
        onPress();
      }} style={styles.create}>
      <Icon name="add" size={19} color={disabled ? "#a98a97" : place.icon} />
      <AppText variant="rowTitle" chrome style={disabled && { color: "#a98a97" }}>Create</AppText>
    </Tap>
  );
}

function Order({ sort, onChange }: { sort: Sort; onChange: (sort: Sort) => void }) {
  const place = usePlaceTheme()!;
  return (
    <View style={styles.order} accessibilityRole="tablist" accessibilityLabel="Order guilds">
      {SORTS.map(({ value, label, flex }) => {
        const on = value === sort;
        return (
          <Tap key={value} press="control" accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on}
            onPress={() => {
              haptics.selection();
              onChange(value);
            }} style={[styles.sort, { flex }, on && { backgroundColor: place.button }]}>
            <AppText variant="rowTitle" chrome numberOfLines={1} tone={on ? "textPrimary" : "textSecondary"}>{label}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

/** Something that is under way with a guild: your request (17) or the wait (18). */
function Card({ mark, title, line, action, testID, label }: { mark: React.ReactNode; title: string; line: string; action?: React.ReactNode; testID: string; label?: string }) {
  const place = usePlaceTheme()!;
  return (
    <View testID={testID} accessible={!action} accessibilityLabel={label} style={[styles.card, { backgroundColor: place.surface }]}>
      {mark}
      <View style={styles.grow}>
        <AppText variant="rewardTitle" style={styles.cardTitle}>{title}</AppText>
        <AppText variant={action ? "noteLine" : "adventureWhen"} tone="textSecondary">{line}</AppText>
      </View>
      {action}
    </View>
  );
}

/** 16: a friend's invitation. */
function Invitation({ title, detail, emblem, label, onOpen, onAccept, onDecline, blocked, busy }: {
  title: string; detail: readonly string[]; emblem: React.ReactNode; label: string; onOpen: () => void; onAccept: () => void; onDecline: () => void; blocked: boolean; busy: boolean;
}) {
  const place = usePlaceTheme()!;
  return (
    <View testID="guild-invite" style={[styles.invitation, { backgroundColor: place.surface }]}>
      <FlatRow ruled small height={56} ruleInset={51} rule={false} leading={emblem} title={title} detail={detail.join("  ·  ")} accessibilityLabel={label} onPress={onOpen} />
      <View style={styles.answers}>
        <Button label="Accept" disabled={blocked || busy} onPress={onAccept} style={styles.answer} />
        <Button variant="secondary" label="Decline" disabled={busy} onPress={onDecline} style={styles.answer} />
      </View>
    </View>
  );
}

// The frame's y: the street to 368, a card 376 to 448 (an invitation to 510), the search 48 high and 14 under it, the
// order 8 under that and 44 high, the guilds 8 under the order and 64 apart.
const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0, gap: 2 },
  message: { marginHorizontal: -20 },
  blocks: { marginTop: 8, gap: 14 },
  loading: { marginTop: 20 },
  rows: { marginTop: 6 },
  create: { minHeight: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: places.hall },
  order: { flexDirection: "row", gap: 4, marginTop: 8 },
  sort: { minHeight: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  card: { minHeight: 72, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 14 },
  cardTitle: { lineHeight: 21 },
  invitation: { borderRadius: 18, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  answers: { flexDirection: "row", gap: 10, marginTop: 8, marginHorizontal: -4 },
  answer: { flex: 1, minHeight: 48, borderRadius: 13 },
});
