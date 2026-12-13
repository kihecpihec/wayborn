// Guild details (GLD-07): About for everyone; Members and Territory for members only. The roster and its contributions
// never reach a non-member (D26 point 6). Leader and Officer actions live in the member menus; the server enforces them.
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, Button, Chip, RaisedSurface, Segmented, confirmAction, haptics } from "../ui";
import { formatArea } from "../progressDisplay";
import { focusBounds, requestMapFocus } from "../mapFocus";
import { ActionMenu, Notice, OfflineNotice, PlayerRow } from "../social/parts";
import { useSafety } from "../social/useSafety";
import { useLoad } from "../social/SocialProvider";
import { loadGuildGround } from "./territory";
import { ZoneImage } from "../territory/ZoneImage";
import { Emblem, RoleChip, RosterRow, useGuildReport } from "./parts";
import { useGuild } from "./GuildProvider";
import { contributionShares, heldText, joinMessage, MAX_MEMBERS, OFFLINE_NOTE, zoneCount, zonesText } from "./model";
import type { GuildView, RosterEntry, StaffView } from "./types";

type Tab = "about" | "members" | "territory";

export function GuildDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const id = String(params.id);
  const { api, state, refresh } = useGuild();
  const [tab, setTab] = useState<Tab>(params.tab === "members" || params.tab === "territory" ? params.tab : "about");
  const [note, setNote] = useState("");
  const viewLoad = useLoad(() => api.view(id), id);
  const view = viewLoad.data;
  const failed = viewLoad.status === "offline";
  const load = viewLoad.reload;
  const safety = useSafety(() => void load());

  const ok = view && view.status === "ok" ? view : null;
  const member = ok?.member === true;
  const role = ok?.role ?? null;
  const report = useGuildReport(async (reason) => (await api.report(id, reason))?.status === "ok");
  const changed = async () => {
    await Promise.all([load(), refresh()]);
  };
  const run = async (task: () => Promise<{ status: string } | null>, done: string, bad: Record<string, string> = {}) => {
    const result = await task();
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "ok") {
      haptics.confirmed();
      setNote(done);
    } else setNote(bad[result.status] ?? "That is not allowed.");
    await changed();
  };

  const leave = async () => {
    const yes = await confirmAction({
      title: `Leave ${ok?.guild.name}?`,
      message: "Your own discovery and territory stay yours. You can join or start another guild after 24 hours.",
      confirmLabel: "Leave guild",
      cancelLabel: "Stay",
      destructive: true,
    });
    if (!yes) return;
    const result = await api.leave();
    if (!result) return setNote(OFFLINE_NOTE);
    if (result.status === "transfer_first") return setNote("Make someone else Leader first (Members > ⋯ > Make Leader).");
    await refresh();
    router.dismissAll?.();
    router.replace("/guild");
  };
  const disband = async () => {
    const yes = await confirmAction({
      title: `Disband ${ok?.guild.name}?`,
      message: "Everyone leaves at once, with no waiting period. Their discovery and territory stay theirs. This cannot be undone.",
      confirmLabel: "Disband guild",
      cancelLabel: "Keep",
      destructive: true,
    });
    if (!yes) return;
    const result = await api.disband();
    if (!result) return setNote(OFFLINE_NOTE);
    await refresh();
    router.replace("/guild");
  };

  const menu = ok
    ? member
      ? [
          ...(role === "leader" ? [{ label: "Edit guild", icon: "settings" as const, onPress: () => router.push("/guild/edit") }] : []),
          ...(role === "leader" ? [{ label: "Disband guild", icon: "trash" as const, destructive: true, onPress: () => void disband() }] : []),
          { label: "Leave guild", icon: "back" as const, destructive: true, onPress: () => void leave() },
          { label: "Report guild", icon: "flag" as const, destructive: true, onPress: () => report.start() },
        ]
      : [{ label: "Report guild", icon: "flag" as const, destructive: true, onPress: () => report.start() }]
    : [];
  return (
    <PushedScreen
      title={ok?.guild.name ?? "Guild"}
      testID="guild-detail-screen"
      onBack={() => router.back()}
      accessory={menu.length ? <ActionMenu label="Guild options" items={menu} testID="guild-detail-menu" /> : undefined}
    >
      {failed && !view ? <OfflineNotice what="this guild" retry={() => void load()} /> : null}
      {!view && !failed ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view?.status === "not_found" ? (
        <Notice title="Guild not available" body="This guild is gone, or you can no longer see it." action={{ label: "Back to Guild", onPress: () => router.replace("/guild") }} />
      ) : null}
      {ok ? (
        <>
          <View style={styles.hero}>
            <Emblem id={ok.guild.emblem} width={72} label={`${ok.guild.name} emblem`} />
            <View style={styles.chips}>
              <Chip label={`${ok.guild.members} ${ok.guild.members === 1 ? "member" : "members"}`} icon="friends" surface="glass" />
              <Chip label={formatArea(ok.guild.areaM2)} icon="place" surface="glass" />
              {role ? <RoleChip role={role} /> : null}
            </View>
          </View>
          {member ? (
            <Segmented<Tab>
              label="Guild sections"
              value={tab}
              onChange={setTab}
              options={[{ value: "about", label: "About" }, { value: "members", label: "Members" }, { value: "territory", label: "Territory" }]}
            />
          ) : null}
          {note || report.message || safety.message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{note || report.message || safety.message}</AppText> : null}
          {tab === "about" || !member ? (
            <About view={ok} waitMs={state?.waitMs ?? 0} inOther={!!state?.guild && !member} onChanged={changed} setNote={setNote} />
          ) : tab === "members" ? (
            <Members view={ok} onChanged={changed} setNote={setNote} run={run} safety={safety} />
          ) : (
            <Territory name={ok.guild.name} />
          )}
        </>
      ) : null}
      {report.picker}
      {safety.picker}
    </PushedScreen>
  );
}

function About({ view, waitMs, inOther, onChanged, setNote }: { view: Extract<GuildView, { status: "ok" }>; waitMs: number; inOther: boolean; onChanged: () => Promise<void>; setNote: (s: string) => void }) {
  const { api, state } = useGuild();
  const g = view.guild;
  const [busy, setBusy] = useState(false);
  const request = async () => {
    setBusy(true);
    const result = await api.request(g.id);
    setBusy(false);
    if (!result) setNote(OFFLINE_NOTE);
    else {
      setNote(joinMessage(result.status, waitMs));
      if (result.status === "joined") haptics.confirmed();
    }
    await onChanged();
  };
  const pending = state?.pending.find((p) => p.guild.id === g.id);
  const cancel = async () => {
    if (!pending) return;
    setNote((await api.cancelRequest(pending.requestId)) ? "Request cancelled." : OFFLINE_NOTE);
    await onChanged();
  };
  return (
    <>
      <RaisedSurface style={styles.panel}>
        <AppText variant="overline" tone="textSecondary">About</AppText>
        <AppText>{g.description || "No description yet."}</AppText>
        {g.leader ? <AppText variant="caption" tone="textSecondary">{`Led by ${g.leader.name}`}</AppText> : null}
        <View style={styles.chips}>
          {(["walker", "runner", "cyclist"] as const).map((spec) => (g.mix[spec] > 0 ? <Chip key={spec} label={`${g.mix[spec]} ${spec === "walker" ? "Walker" : spec === "runner" ? "Runner" : "Cyclist"}${g.mix[spec] === 1 ? "" : "s"}`} icon={spec === "walker" ? "walk" : spec === "runner" ? "run" : "cycle"} surface="glass" /> : null))}
        </View>
        <AppText variant="caption" tone="textSecondary">{g.policy === "open" ? "Open to all: anyone can join." : "By request: a Leader or Officer approves."}</AppText>
      </RaisedSurface>
      {!view.member ? (
        pending || view.requested ? (
          <Button variant="secondary" label="Cancel request" onPress={() => void cancel()} testID="guild-cancel-request" />
        ) : inOther ? (
          <AppText variant="caption" tone="textSecondary">Leave your guild to join another.</AppText>
        ) : (
          <Button
            variant="primary"
            label={g.policy === "open" ? "Join guild" : "Request to join"}
            icon="personAdd"
            disabled={busy || waitMs > 0 || g.members >= MAX_MEMBERS}
            loading={busy}
            onPress={() => void request()}
            testID="guild-join"
          />
        )
      ) : null}
      {!view.member && g.members >= MAX_MEMBERS ? <AppText variant="caption" tone="textSecondary">This guild is full.</AppText> : null}
      <AppText variant="caption" tone="textSecondary">Members see each other&apos;s names and held area. No one sees routes or where you are.</AppText>
    </>
  );
}

function Members({ view, onChanged, setNote, run, safety }: {
  view: Extract<GuildView, { status: "ok" }>;
  onChanged: () => Promise<void>;
  setNote: (s: string) => void;
  run: (task: () => Promise<{ status: string } | null>, done: string, bad?: Record<string, string>) => Promise<void>;
  safety: ReturnType<typeof useSafety>;
}) {
  const router = useRouter();
  const { api } = useGuild();
  const role = view.role;
  const staff = role === "leader" || role === "officer";
  const roster = useMemo(() => view.roster ?? [], [view.roster]);
  const shares = useMemo(() => contributionShares(roster), [roster]);
  const requestsLoad = useLoad<StaffView | null>(async () => (staff ? api.staff() : { status: "forbidden" }), `staff:${staff}`);
  const requests = requestsLoad.data;
  const loadRequests = requestsLoad.reload;
  const decide = async (id: string, accept: boolean) => {
    const result = await api.respondRequest(id, accept);
    if (!result) setNote(OFFLINE_NOTE);
    else if (result.status === "accepted") setNote("Request accepted.");
    else if (result.status === "declined") setNote("Request declined.");
    else setNote(joinMessage(result.status as never));
    await Promise.all([loadRequests(), onChanged()]);
  };
  const remove = async (name: string) => {
    const yes = await confirmAction({ title: `Remove ${name}?`, message: "They lose guild access at once and wait 24 hours before joining another guild. Their territory stays theirs.", confirmLabel: "Remove", cancelLabel: "Keep", destructive: true });
    if (yes) await run(() => api.remove(name), `${name} was removed.`);
  };
  const transfer = async (name: string) => {
    const yes = await confirmAction({ title: `Make ${name} Leader?`, message: "You become an Officer. Only the Leader can edit the guild and change roles.", confirmLabel: "Make Leader", cancelLabel: "Cancel" });
    if (yes) await run(() => api.transfer(name), `${name} is the Leader now.`);
  };
  const actions = (entry: RosterEntry) => {
    if (entry.you || entry.role === "leader") return null;
    const items = [] as { label: string; icon: "person" | "shield" | "personRemove" | "block" | "flag"; destructive?: boolean; onPress: () => void }[];
    if (role === "leader") {
      items.push(
        entry.role === "officer"
          ? { label: "Make Member", icon: "person", onPress: () => void run(() => api.setRole(entry.name, "member"), `${entry.name} is a Member.`) }
          : { label: "Make Officer", icon: "shield", onPress: () => void run(() => api.setRole(entry.name, "officer"), `${entry.name} is an Officer.`, { officer_limit: "A guild has at most 5 Officers." }) },
        { label: "Make Leader", icon: "person", onPress: () => void transfer(entry.name) },
      );
    }
    if (role === "leader" || (role === "officer" && entry.role === "member")) items.push({ label: "Remove from guild", icon: "personRemove", destructive: true, onPress: () => void remove(entry.name) });
    // Across a block there is no direct interaction left to offer: management above stays.
    if (!entry.blocked) items.push({ label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(entry.name) }, { label: "Report", icon: "flag", destructive: true, onPress: () => safety.report(entry.name) });
    if (items.length === 0) return null;
    return <ActionMenu label={`More for ${entry.name}`} items={items} />;
  };
  return (
    <>
      {requests?.status === "ok" && requests.requests.length > 0 ? (
        <RaisedSurface style={styles.panel} testID="guild-requests">
          <AppText variant="overline" tone="textSecondary">{`${requests.requests.length} JOIN ${requests.requests.length === 1 ? "REQUEST" : "REQUESTS"}`}</AppText>
          {requests.requests.map((r) => (
            <View key={r.requestId} style={styles.request}>
              <PlayerRow testID={`request-${r.name}`} name={r.name} look={r.look} onPress={() => router.push({ pathname: "/players/[name]", params: { name: r.name } })} />
              <View style={styles.inline}>
                <Button variant="primary" label="Accept" onPress={() => void decide(r.requestId, true)} />
                <Button variant="secondary" label="Decline" onPress={() => void decide(r.requestId, false)} />
              </View>
            </View>
          ))}
        </RaisedSurface>
      ) : null}
      <RaisedSurface style={styles.panel}>
        <View style={styles.rowHead}>
          <AppText variant="cardTitle">Members</AppText>
          <AppText variant="caption" tone="textSecondary">Contribution</AppText>
        </View>
        {roster.map((entry, i) => (
          <RosterRow key={entry.name} entry={entry} share={shares[i]} trailing={actions(entry)} />
        ))}
      </RaisedSurface>
      <AppText variant="caption" tone="textSecondary">Role sets permissions. The Walker, Runner or Cyclist badge is only a preference; it grants nothing and never rewrites past contributions. Contribution is the ground each member holds now.</AppText>
      {staff ? <Button variant="secondary" label="Invite a friend" icon="personAdd" onPress={() => router.push("/guild/invite")} testID="guild-invite-button" /> : null}
    </>
  );
}

function Territory({ name }: { name: string }) {
  const router = useRouter();
  const { api } = useGuild();
  const ground = useLoad(() => loadGuildGround(api), "ground");
  const cells = ground.data?.cells ?? null;
  const total = ground.data?.totalM2 ?? 0;
  const failed = ground.status === "offline";
  const load = ground.reload;
  const ids = useMemo(() => (cells ?? []).map((c) => c[0]), [cells]);
  const zones = useMemo(() => zoneCount(ids), [ids]);
  const framing = useMemo(() => focusBounds(ids), [ids]);
  const showOnMap = () => {
    if (!framing) return;
    requestMapFocus(framing);
    router.navigate("/");
  };
  if (failed && !ground.data) return <OfflineNotice what="your guild's ground" retry={() => void load()} />;
  if (!ground.data) return <AppText tone="textSecondary">Loading…</AppText>;
  return (
    <>
      {ids.length > 0 ? <ZoneImage cells={ids} label={`Shape of ${name}'s ground inside your revealed map, ${zonesText(zones)}`} /> : (
        <Notice title="Nothing on your map yet" body="Guild ground appears here once it lies inside the part of the map you have revealed. Your guild still holds it." />
      )}
      <RaisedSurface style={styles.panel}>
        <View style={styles.rowHead}>
          <AppText variant="cardTitle">{ids.length > 0 ? zonesText(zones) : "No revealed zones"}</AppText>
          <AppText variant="rowLabel" tone="textAccent">{heldText(total)}</AppText>
        </View>
        <AppText variant="caption" tone="textSecondary">{`Guild total ${heldText(total)}. Zones count only ground inside your revealed map.`}</AppText>
        <Chip label="Zones only · no routes" icon="shieldCheck" surface="glass" />
      </RaisedSurface>
      <Button label="Show on map" icon="map" disabled={!framing} onPress={showOnMap} testID="guild-show-on-map" />
    </>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "flex-start", gap: 12 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  panel: { padding: 14, gap: 10 },
  rowHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  inline: { flexDirection: "row", gap: 8, paddingHorizontal: 12 },
  request: { gap: 8 },
});
