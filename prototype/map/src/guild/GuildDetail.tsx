// Guild details (GLD-07, design/journeys U01 to U14): About for everyone; Members and Territory for members only. The roster
// never reaches a non-member (D26 point 6). Leader and Officer actions live in the member menus; the server enforces them.
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, BlockHead, Button, Figures, FlatRow, InfoNotice, LandscapeHero, Segmented, color, confirmAction, haptics } from "../ui";
import { formatArea } from "../progressDisplay";
import { focusBounds, requestMapFocus } from "../map/mapFocus";
import { ActionMenu, Notice, OfflineNotice, PlayerPortrait, type MenuItem } from "../social/parts";
import { useSafety } from "../social/useSafety";
import { useLoad } from "../social/SocialProvider";
import { ZoneImage } from "../territory/ZoneImage";
import { BACKDROP_STILLS } from "../showcase/sources.generated";
import { Emblem, useGuildReport } from "./parts";
import { useGuild } from "./GuildProvider";
import { joinMessage, MAX_MEMBERS, OFFLINE_NOTE, roleLabel, zoneCount, zonesText } from "./model";
import type { GuildView, RosterEntry, StaffView } from "./types";

type Tab = "about" | "members" | "territory";

export function GuildDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; tab?: string; from?: string }>();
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
      message: "You’ll leave this guild and lose access to its member tools.",
      confirmLabel: "Leave guild",
      cancelLabel: "Cancel",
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
      message: "All members will lose their membership. You can’t undo this.",
      confirmLabel: "Disband guild",
      cancelLabel: "Cancel",
      destructive: true,
    });
    if (!yes) return;
    const result = await api.disband();
    if (!result) return setNote(OFFLINE_NOTE);
    await refresh();
    router.replace("/guild");
  };

  // design/journeys U07: Edit guild, Report guild, Leave guild, Disband guild; a non-member can only report.
  const menu = ok
    ? member
      ? [
          ...(role === "leader" ? [{ label: "Edit guild", icon: "settings" as const, onPress: () => router.push("/guild/edit") }] : []),
          { label: "Report guild", icon: "flag" as const, onPress: () => report.start() },
          { label: "Leave guild", icon: "signOut" as const, destructive: true, onPress: () => void leave() },
          ...(role === "leader" ? [{ label: "Disband guild", icon: "trash" as const, destructive: true, onPress: () => void disband() }] : []),
        ]
      : [{ label: "Report guild", icon: "flag" as const, onPress: () => report.start() }]
    : [];
  const otherGuild = !!ok && !member && !!state?.guild && state.guild.id !== ok.guild.id;
  const message = note || report.message || safety.message;
  return (
    <PushedScreen
      title={ok?.guild.name ?? "Guild"}
      testID="guild-detail-screen"
      onBack={() => router.back()}
      accessory={menu.length ? <ActionMenu label="Guild options" title="Guild options" items={menu} testID="guild-detail-menu" /> : undefined}
    >
      {failed && !view ? <OfflineNotice what="this guild" retry={() => void load()} /> : null}
      {!view && !failed ? <AppText tone="textSecondary">Loading…</AppText> : null}
      {view?.status === "not_found" ? (
        <Notice title="Guild not available" body="This guild is gone, or you can no longer see it." action={{ label: "Back to Guild", onPress: () => router.replace("/guild") }} />
      ) : null}
      {ok && otherGuild ? (
        <OtherGuild view={ok} own={state!.guild!.name} message={message} back={() => router.back()} backLabel={params.from === "profile" ? "Back to profile" : "Back"} />
      ) : ok && !member && (ok.requested || state?.pending.some((p) => p.guild.id === ok.guild.id)) ? (
        <RequestSent view={ok} message={message === joinMessage("requested") ? "" : message} onChanged={changed} setNote={setNote} />
      ) : ok ? (
        <>
          <LandscapeHero source={BACKDROP_STILLS.harvest} height={174} fadeTop={66.1} fadeBottom={87} style={styles.hero}>
            <View style={styles.crest}>
              <Emblem id={ok.guild.emblem} width={(84 * 16) / 19} label={`${ok.guild.name} emblem`} />
            </View>
            <View style={styles.heroLine} accessible accessibilityLabel={`${membersText(ok.guild.members)}, ${formatArea(ok.guild.areaM2)}`}>
              <AppText variant="explanation">{membersText(ok.guild.members)}</AppText>
              <View style={styles.heroRule} />
              <AppText variant="explanation">{formatArea(ok.guild.areaM2)}</AppText>
            </View>
          </LandscapeHero>
          {member ? (
            <View style={styles.sections}>
              <Segmented<Tab>
                label="Guild sections"
                value={tab}
                onChange={setTab}
                options={[{ value: "about", label: "About" }, { value: "members", label: "Members" }, { value: "territory", label: "Territory" }]}
              />
            </View>
          ) : null}
          {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" style={styles.message}>{message}</AppText> : null}
          {tab === "about" || !member ? (
            <About view={ok} waitMs={state?.waitMs ?? 0} onChanged={changed} setNote={setNote} />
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

const membersText = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;
const SPECS = [["walker", "Walkers", "Walker"], ["runner", "Runners", "Runner"], ["cyclist", "Cyclists", "Cyclist"]] as const;

/** design/journeys U14: a guild seen by a member of another guild. Only what anyone may see; no join action. */
function OtherGuild({ view, own, message, back, backLabel }: {
  view: Extract<GuildView, { status: "ok" }>; own: string; message: string; back: () => void; backLabel: string;
}) {
  const g = view.guild;
  return (
    <>
      <LandscapeHero source={BACKDROP_STILLS.harvest} height={219} fadeTop={83.2} fadeBottom={109.5} style={styles.hero}>
        <View style={styles.otherCrest}>
          <Emblem id={g.emblem} width={(92 * 16) / 19} label={`${g.name} emblem`} />
        </View>
        <AppText variant="claimTitle" align="center" accessibilityRole="header" style={styles.otherName}>{g.name}</AppText>
      </LandscapeHero>
      <View style={styles.otherFigures}>
        <Figures items={[{ value: String(g.members), label: "Members" }, { value: formatArea(g.areaM2), label: "Territory" }]} />
      </View>
      <View style={styles.otherAbout}>
        <BlockHead title="About" />
      </View>
      <View style={styles.description}>
        <AppText variant="explanation" tone="textSecondary">{g.description || "No description yet."}</AppText>
      </View>
      {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary">{message}</AppText> : null}
      <View style={styles.otherNotice}>
        <InfoNotice icon="shield" iconColor={color.info} minHeight={65} text={`You’re a member of ${own}. You can only belong to one guild at a time.`} />
      </View>
      <View style={styles.otherAction}>
        <Button variant="secondary" label={backLabel} icon="person" onPress={back} testID="guild-back" />
      </View>
    </>
  );
}

/** design/journeys U13: a request to join waiting for a leader or officer, and the way to withdraw it. */
function RequestSent({ view, message, onChanged, setNote }: {
  view: Extract<GuildView, { status: "ok" }>; message: string; onChanged: () => Promise<void>; setNote: (s: string) => void;
}) {
  const { api, state } = useGuild();
  const g = view.guild;
  const pending = state?.pending.find((p) => p.guild.id === g.id);
  const cancel = async () => {
    if (!pending) return;
    setNote((await api.cancelRequest(pending.requestId)) ? "Request cancelled." : OFFLINE_NOTE);
    await onChanged();
  };
  return (
    <View testID="guild-request-sent">
      <LandscapeHero source={BACKDROP_STILLS.harvest} height={219} fadeTop={83.2} fadeBottom={109.5} style={styles.hero}>
        <View style={styles.sentCrest}>
          <Emblem id={g.emblem} width={(94 * 16) / 19} label={`${g.name} emblem`} />
        </View>
      </LandscapeHero>
      <AppText variant="goalStateTitle" align="center" accessibilityRole="header" style={styles.sentTitle}>Request sent</AppText>
      <View style={styles.sentBody}>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.sentText}>
          A leader or officer can approve your request. You can still compete in Frontier.
        </AppText>
      </View>
      {message ? <AppText accessibilityLiveRegion="polite" tone="textSecondary" align="center">{message}</AppText> : null}
      <View style={styles.sentAction}>
        <Button variant="secondary" label="Cancel request" disabled={!pending} onPress={() => void cancel()} testID="guild-cancel-request" />
      </View>
    </View>
  );
}

/** design/journeys U01: the guild's line, who travels how, how joining works and the join action. */
function About({ view, waitMs, onChanged, setNote }: { view: Extract<GuildView, { status: "ok" }>; waitMs: number; onChanged: () => Promise<void>; setNote: (s: string) => void }) {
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
  const full = !view.member && g.members >= MAX_MEMBERS;
  const policy = g.policy === "open"
    ? "Open to all. Anyone can join right away."
    : view.member ? "By request. A leader or officer reviews each request." : "By request. A leader or officer reviews your request.";
  return (
    <>
      <AppText variant="aboutLine" align="center" style={view.member ? styles.aboutLine : styles.aboutLineAlone}>{g.description || "No description yet."}</AppText>
      <View style={styles.mix}>
        <Figures items={SPECS.map(([key, many, one]) => ({ value: String(g.mix[key]), label: g.mix[key] === 1 ? one : many }))} />
      </View>
      <View style={styles.policy}>
        <InfoNotice icon="shieldCheck" iconColor={color.info} minHeight={65} text={policy} />
      </View>
      {full ? <AppText variant="caption" tone="textSecondary" align="center">This guild is full.</AppText> : null}
      {!view.member ? (
        <View style={styles.join}>
          {pending || view.requested ? (
            <Button variant="secondary" label="Cancel request" onPress={() => void cancel()} testID="guild-cancel-request" />
          ) : (
            <Button
              variant="primary"
              label={g.policy === "open" ? "Join guild" : "Request to join"}
              icon="personAdd"
              disabled={busy || waitMs > 0 || full}
              loading={busy}
              onPress={() => void request()}
              testID="guild-join"
            />
          )}
        </View>
      ) : null}
    </>
  );
}

/** design/journeys U02, and inline under the crest on the Guild tab (Frontier review 05) with `home`. */
export function Members({ view, onChanged, setNote, run, safety, home = false }: {
  view: Extract<GuildView, { status: "ok" }>;
  home?: boolean;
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
  const guild = view.guild.name;
  const remove = async (name: string) => {
    const yes = await confirmAction({ title: `Remove ${name}?`, message: `${name} will lose access to ${guild}’s guild tools.`, confirmLabel: "Remove from guild", cancelLabel: "Cancel", destructive: true });
    if (yes) await run(() => api.remove(name), `${name} was removed.`);
  };
  const transfer = async (name: string) => {
    const yes = await confirmAction({ title: "Transfer leadership?", message: `${name} will become the leader of ${guild}. You’ll give up your role as leader.`, confirmLabel: `Make ${name} leader`, cancelLabel: "Cancel" });
    if (yes) await run(() => api.transfer(name), `${name} is the Leader now.`);
  };
  // design/journeys U08: Make Officer (or Member), Make Leader, Report, Block, Remove from guild.
  const actions = (entry: RosterEntry) => {
    if (entry.you || entry.role === "leader") return null;
    const items: MenuItem[] = [];
    if (role === "leader") {
      items.push(
        entry.role === "officer"
          ? { label: "Make Member", icon: "person", onPress: () => void run(() => api.setRole(entry.name, "member"), `${entry.name} is a Member.`) }
          : { label: "Make Officer", icon: "shieldCheck", onPress: () => void run(() => api.setRole(entry.name, "officer"), `${entry.name} is an Officer.`, { officer_limit: "A guild has at most 5 Officers." }) },
        { label: "Make Leader", icon: "crown", onPress: () => void transfer(entry.name) },
      );
    }
    // Across a block there is no direct interaction left to offer: management stays.
    if (!entry.blocked) items.push({ label: "Report", icon: "flag", onPress: () => safety.report(entry.name) }, { label: "Block", icon: "block", destructive: true, onPress: () => void safety.block(entry.name) });
    if (role === "leader" || (role === "officer" && entry.role === "member")) items.push({ label: "Remove from guild", icon: "personRemove", destructive: true, onPress: () => void remove(entry.name) });
    if (items.length === 0) return null;
    return <ActionMenu label={`More for ${entry.name}`} title={entry.name} items={items} />;
  };
  const waiting = requests?.status === "ok" ? requests.requests : [];
  return (
    <>
      {waiting.length > 0 ? (
        <View style={home ? styles.homeRequests : styles.requests} testID="guild-requests">
          <BlockHead title={waiting.length === 1 ? "Join request" : "Join requests"} />
          {waiting.map((r) => (
            <View key={r.requestId} style={styles.request}>
              <FlatRow ruled small testID={`request-${r.name}`} height={66} leading={<PlayerPortrait look={r.look} />} title={r.name}
                onPress={() => router.push({ pathname: "/players/[name]", params: { name: r.name } })} />
              <View style={styles.decide}>
                <Button variant="primary" label="Accept" onPress={() => void decide(r.requestId, true)} style={styles.grow} />
                <Button variant="secondary" label="Decline" onPress={() => void decide(r.requestId, false)} style={styles.grow} />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <View style={home ? (waiting.length ? styles.homeRosterAfter : styles.homeRequests) : waiting.length ? styles.rosterAfter : styles.roster}>
        <BlockHead title={home ? membersText(view.guild.members) : "Members"} action={staff ? "Invite a friend" : undefined} onAction={() => router.push("/guild/invite")} testID="guild-invite" />
        <View style={styles.rosterRows}>
          {roster.map((entry) => {
            const more = actions(entry);
            return (
              <View key={entry.name} testID={`member-${entry.name}`}>
                <FlatRow ruled small height={67} leading={<PlayerPortrait look={entry.look ?? {}} />} title={entry.name}
                  detail={[roleLabel[entry.role], ...(entry.you ? ["You"] : []), ...(entry.blocked ? ["Blocked"] : [])]} />
                {more ? <View style={styles.more}>{more}</View> : null}
              </View>
            );
          })}
        </View>
      </View>
    </>
  );
}

/** design/journeys U03, and inline under the guild's figures on the Guild tab (Frontier review 06) with `home`. */
export function Territory({ name, home = false }: { name: string; home?: boolean }) {
  const router = useRouter();
  const { ground } = useGuild();
  const cells = ground.data?.cells ?? null;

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
      {ids.length > 0 ? (
        <View style={home ? styles.homeShape : styles.shape}>
          <ZoneImage card grid={{ columns: 24, rows: 10 }} height={162} cells={ids} label={`Shape of ${name}'s ground inside your revealed map, ${zonesText(zones)}`} />
        </View>
      ) : (
        <Notice title="No guild territory visible yet" body="Explore more of the map to reveal guild territory." />
      )}
      {home ? (
        <View style={styles.homeExplored}>
          <AppText variant="explanation" tone="textSecondary" align="center">Only ground you’ve explored is shown.</AppText>
        </View>
      ) : (
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.explored}>Only ground you’ve explored is visible here.</AppText>
      )}
      <View style={home ? styles.homeShow : styles.show}>
        <Button label="Show on map" icon="map" disabled={!framing} onPress={showOnMap} testID="guild-show-on-map" />
      </View>
    </>
  );
}

// design/journeys U01 to U03 (screen y): the landscape 107 to 281 with the crest 42 into it and the line at 241, the
// switch 302; About: the guild's line 385, the mix 466, the notice 557, the join action 735. Members: the request head
// 371, its row 405 (66 tall), Accept and Decline 483, the roster head 557, rows from 600 (67 tall). Territory: the
// shape 382 (350 × 162), the note 575, Show on map 720. U14: the landscape 107 to 326, the crest 46 into it, the name
// 259, figures 355, About 462, the line 500, the notice 580 and the back action 720.
const styles = StyleSheet.create({
  hero: { marginTop: -4 },
  crest: { position: "absolute", top: 42, alignSelf: "center" },
  heroLine: { position: "absolute", top: 132, left: 0, right: 0, height: 40, flexDirection: "row", justifyContent: "center", alignItems: "center" },
  heroRule: { width: 1, height: 15, marginHorizontal: 10, backgroundColor: color.textPrimary, opacity: 0.52 },
  sections: { marginTop: 9 },
  message: { marginTop: 6 },
  aboutLine: { marginTop: 29, lineHeight: 39 },
  aboutLineAlone: { marginTop: 29, lineHeight: 39 },
  mix: { marginTop: 32 },
  policy: { marginTop: 24 },
  join: { marginTop: "auto", marginBottom: -3, paddingTop: 12 },
  requests: { marginTop: 13 },
  request: { marginTop: 4 },
  decide: { flexDirection: "row", gap: 12, marginTop: 12 },
  grow: { flex: 1 },
  roster: { marginTop: 15 },
  rosterAfter: { marginTop: 8 },
  rosterRows: { marginTop: 12 },
  more: { position: "absolute", right: 5, top: 0, bottom: 0, justifyContent: "center" },
  shape: { marginTop: 26 },
  // Frontier review 05, 06 on the Guild tab (12 pt between blocks): after the switch at 331, the request head at 384
  // and the roster head 10 under Accept; the figures at 387, the shape at 461, the note at 624 (48 tall), Show on map at 678.
  homeRequests: { marginTop: -5 },
  homeRosterAfter: { marginTop: -4 },
  homeShape: { marginTop: 2 },
  homeExplored: { marginTop: -11, minHeight: 48, justifyContent: "center" },
  homeShow: { marginTop: -6 },
  explored: { marginTop: 21, lineHeight: 61 },
  show: { marginTop: "auto", marginBottom: 12, paddingTop: 12 },
  otherCrest: { position: "absolute", top: 44, alignSelf: "center" },
  // U13: the landscape at 107 with the crest at 178, "Request sent" at 370, the line at 442 (86 pt box), the button at 669.
  sentCrest: { position: "absolute", top: 71, alignSelf: "center" },
  sentTitle: { marginTop: 42, lineHeight: 42 },
  sentBody: { minHeight: 86, marginTop: 30, paddingHorizontal: 2, justifyContent: "center" },
  sentText: { lineHeight: 18 },
  sentAction: { marginTop: 141 },
  otherName: { position: "absolute", top: 150, left: -4, right: -4 },
  otherFigures: { marginTop: 17, marginHorizontal: -4 },
  otherAbout: { marginTop: 38 },
  description: { marginTop: -1, minHeight: 50, justifyContent: "center" },
  otherNotice: { marginTop: 20 },
  otherAction: { marginTop: "auto", marginBottom: 12, paddingTop: 12 },
});
