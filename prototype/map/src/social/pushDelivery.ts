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
export type Receipt = { status: "ok" } | { status: "error"; message?: string; details?: { error?: string } };
/** Receipts by ticket id; an id missing from the answer is not ready yet. */
export type ReceiptFetcher = (ids: string[]) => Promise<Record<string, Receipt>>;
export type SavedTicket = { ticket: string; token: string };
export type Store = {
  claim: (limit: number) => Promise<ClaimedGroup[]>;
  saveTickets: (tickets: SavedTicket[]) => Promise<void>;
  dueReceipts: (limit: number) => Promise<SavedTicket[]>;
  doneReceipts: (tickets: string[]) => Promise<void>;
  complete: (outbox: number[], ok: boolean, error?: string) => Promise<void>;
  dropTokens: (tokens: string[]) => Promise<void>;
};
export type DeliveryReport = { groups: number; sent: number; failed: number; dropped: number; receipts: number; credentialErrors: number };

const EXPO_BATCH = 100;

export const expoMessages = (group: ClaimedGroup): ExpoMessage[] =>
  group.tokens.map((to) => ({ to, title: group.title, body: group.body, sound: "default", badge: group.badge, priority: "high", data: { path: group.link } }));

/** Sends every claimed group. A group counts as sent when at least one device accepted it. */
export async function deliver(groups: ClaimedGroup[], send: Sender, store: Pick<Store, "complete" | "dropTokens" | "saveTickets">): Promise<DeliveryReport> {
  const report: DeliveryReport = { groups: groups.length, sent: 0, failed: 0, dropped: 0, receipts: 0, credentialErrors: 0 };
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
    // Remember accepted tickets: the service reports bad devices in their receipts, later.
    const saved = messages.flatMap((message, i) => {
      const ticket = tickets[i];
      return ticket?.status === "ok" && ticket.id ? [{ ticket: ticket.id, token: message.to }] : [];
    });
    if (saved.length) await store.saveTickets(saved).catch(() => undefined);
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

/**
 * Looks at the receipts of tickets sent at least 15 minutes ago. A device the service calls unregistered is dropped;
 * answered tickets are forgotten; tickets without an answer yet stay for the next run (the database forgets them after
 * 24 hours). Credential errors are counted so the operator sees a broken push key.
 */
export async function checkReceipts(store: Pick<Store, "dueReceipts" | "doneReceipts" | "dropTokens">, fetchReceipts: ReceiptFetcher, report: DeliveryReport, batch = 300) {
  const due = await store.dueReceipts(batch);
  for (let i = 0; i < due.length; i += EXPO_BATCH) {
    const part = due.slice(i, i + EXPO_BATCH);
    const answers = await fetchReceipts(part.map((t) => t.ticket));
    const answered = part.filter((t) => answers[t.ticket]);
    const dead = answered.filter((t) => {
      const r = answers[t.ticket];
      return r.status === "error" && r.details?.error === "DeviceNotRegistered";
    }).map((t) => t.token);
    report.credentialErrors += answered.filter((t) => {
      const r = answers[t.ticket];
      return r.status === "error" && r.details?.error === "InvalidCredentials";
    }).length;
    if (dead.length) {
      await store.dropTokens([...new Set(dead)]);
      report.dropped += dead.length;
    }
    if (answered.length) await store.doneReceipts(answered.map((t) => t.ticket));
    report.receipts += answered.length;
  }
}

/** One claim-and-send round per call, repeated while the claim keeps returning work, then a receipt check. */
export async function runWorker(store: Store, send: Sender, fetchReceipts?: ReceiptFetcher, rounds = 5, batch = 50): Promise<DeliveryReport> {
  const total: DeliveryReport = { groups: 0, sent: 0, failed: 0, dropped: 0, receipts: 0, credentialErrors: 0 };
  for (let round = 0; round < rounds; round += 1) {
    const groups = await store.claim(batch);
    if (!groups.length) break;
    const report = await deliver(groups, send, store);
    for (const key of Object.keys(total) as (keyof DeliveryReport)[]) total[key] += report[key];
  }
  if (fetchReceipts) await checkReceipts(store, fetchReceipts, total).catch(() => undefined);
  return total;
}
