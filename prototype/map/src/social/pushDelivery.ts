// Push delivery (D25): turns what `push_claim` hands out into Expo push messages and reports the outcome back. It has
// no framework imports so the Edge function (Deno) and the acceptance tests share it. The database already applied
// preferences, blocks, quiet hours and token ownership; this only sends and records.
export type ClaimedGroup = {
  tokens: string[];
  outbox: number[];
  title: string;
  body: string;
  count: number;
  badge: number;
  /** In-app path, e.g. /inbox/<id>. Never a name, place or position. */
  link: string;
};
export type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  sound: "default";
  badge: number;
  priority: "high";
  data: { path: string };
};
export type ExpoTicket = { status: "ok"; id?: string } | { status: "error"; message?: string; details?: { error?: string } };
export type Sender = (messages: ExpoMessage[]) => Promise<ExpoTicket[]>;
export type Store = {
  claim: (limit: number) => Promise<ClaimedGroup[]>;
  complete: (outbox: number[], ok: boolean, error?: string) => Promise<void>;
  dropTokens: (tokens: string[]) => Promise<void>;
};
export type DeliveryReport = { groups: number; sent: number; failed: number; dropped: number };

const EXPO_BATCH = 100;

export const expoMessages = (group: ClaimedGroup): ExpoMessage[] =>
  group.tokens.map((to) => ({ to, title: group.title, body: group.body, sound: "default", badge: group.badge, priority: "high", data: { path: group.link } }));

/** Sends every claimed group. A group counts as sent when at least one device accepted it. */
export async function deliver(groups: ClaimedGroup[], send: Sender, store: Pick<Store, "complete" | "dropTokens">): Promise<DeliveryReport> {
  const report: DeliveryReport = { groups: groups.length, sent: 0, failed: 0, dropped: 0 };
  for (const group of groups) {
    const messages = expoMessages(group);
    const tickets: ExpoTicket[] = [];
    let failure = "";
    try {
      for (let i = 0; i < messages.length; i += EXPO_BATCH) tickets.push(...(await send(messages.slice(i, i + EXPO_BATCH))));
    } catch (error) {
      failure = error instanceof Error ? error.message : "send failed";
    }
    const dead = messages.filter((_, i) => {
      const ticket = tickets[i];
      return ticket?.status === "error" && ticket.details?.error === "DeviceNotRegistered";
    }).map((message) => message.to);
    if (dead.length) {
      await store.dropTokens(dead);
      report.dropped += dead.length;
    }
    const accepted = tickets.some((ticket) => ticket.status === "ok");
    if (accepted) {
      await store.complete(group.outbox, true);
      report.sent += 1;
    } else if (dead.length && dead.length === messages.length) {
      // Every device of this player is gone: nothing to retry.
      await store.complete(group.outbox, false, "no valid device");
      report.failed += 1;
    } else {
      const first = tickets.find((ticket) => ticket.status === "error");
      await store.complete(group.outbox, false, failure || (first && first.status === "error" ? first.message : "") || "not accepted");
      report.failed += 1;
    }
  }
  return report;
}

/** One claim-and-send round per call, repeated while the claim keeps returning work. */
export async function runWorker(store: Store, send: Sender, rounds = 5, batch = 50): Promise<DeliveryReport> {
  const total: DeliveryReport = { groups: 0, sent: 0, failed: 0, dropped: 0 };
  for (let round = 0; round < rounds; round += 1) {
    const groups = await store.claim(batch);
    if (!groups.length) break;
    const report = await deliver(groups, send, store);
    for (const key of Object.keys(total) as (keyof DeliveryReport)[]) total[key] += report[key];
  }
  return total;
}
