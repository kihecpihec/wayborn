// The market stall (design/places shop): what the old trader says, what the words under him say and what can be pressed,
// for each state of the thing being tried on. He never carries news alone: prices, balances and errors are always in the
// words. Pure; no react-native.
import { grouped, shortfall } from "./model.ts";
import type { CatalogItem, EquipResult, PurchaseResult } from "./types";

export type Face = "talk" | "happy" | "calm" | "worried";

/** Why the last tap didn't do what it says. `short`: the coins don't reach. */
export type Trouble = { kind: "unanswered" | "unsold" | "short" | "unsaved" } | { kind: "price"; price: number };

export type Trying = {
  item: CatalogItem;
  owned: boolean;
  /** Part of the saved look. */
  worn: boolean;
  /** Bought just now, on this visit. */
  bought: boolean;
  busy: "buying" | "saving" | null;
  trouble: Trouble | null;
};

export type StallAction =
  | { kind: "buy"; label: string; enabled: boolean }
  | { kind: "short"; label: string }
  | { kind: "buying" }
  | { kind: "wear"; saving: boolean; enabled: boolean };

export type StallView = {
  face: Face;
  /** A line break is where his bubble breaks the line. */
  says: string;
  title: string;
  note: string;
  /** Good news about something that is yours. */
  good: boolean;
  takeOff: boolean;
  action: StallAction | null;
  message: { text: string; trouble: boolean } | null;
  /** `ways`: Collection and Coin history. `goals`: Earn coins with goals. */
  links: "ways" | "goals" | null;
};

export const coins = (n: number) => `${grouped(n)} ${n === 1 ? "coin" : "coins"}`;

/** What it costs now: the server's new price, when it just said so. */
export const priceNow = (item: CatalogItem, trouble: Trouble | null) => (trouble?.kind === "price" ? trouble.price : (item.price ?? 0));

export function stallView({ trying, balance, online, everythingOwned }: { trying: Trying | null; balance: number; online: boolean; everythingOwned: boolean }): StallView {
  if (!trying)
    return {
      ...(everythingOwned ? { face: "happy", says: "You’ve bought\nthe whole stall!", note: "Everything here is yours" } : { face: "talk", says: "Hello, friend!\nWhat’ll it be?", note: "Tap something to try it on" }),
      title: "Your look", good: false, takeOff: false, action: null, message: null, links: "ways",
    };
  const { item, owned, worn, bought, busy, trouble } = trying;
  const view = { title: item.name, takeOff: busy === null, links: null } as const;

  if (worn)
    return { ...view, face: "happy", says: "Look at you!\nIt suits you.", note: "You’re wearing it", good: true, takeOff: false, action: null, message: null, links: "ways" };
  if (owned) {
    const mine = { ...view, good: true, action: { kind: "wear", saving: busy === "saving", enabled: online } } as const;
    if (!online)
      return { ...mine, face: "worried", says: "The line’s\ngone quiet.", note: "Yours. Not worn yet.", message: { text: "Connect to the internet to wear it.", trouble: false } };
    if (trouble)
      return { ...mine, face: "worried", says: "Try that\nonce more?", note: "Yours. Not worn yet.", message: { text: "Couldn’t save.\nYour saved look hasn’t changed.", trouble: true } };
    return bought
      ? { ...mine, face: "happy", says: "All yours!\nWalk far in it.", note: "Bought. Not worn yet.", message: null }
      : { ...mine, face: "talk", says: "Ah, that one’s\nalready yours.", note: "Yours. Not worn yet.", message: null };
  }

  const price = priceNow(item, trouble);
  const short = shortfall(price, balance);
  const sale = { ...view, good: false, note: short ? `You have ${coins(balance)}` : `You’ll have ${coins(balance - price)} left` } as const;
  const buy = { kind: "buy", label: `Buy for ${coins(price)}`, enabled: online } as const;
  if (busy === "buying") return { ...sale, face: "calm", says: "One moment…", action: { kind: "buying" }, message: null };
  if (!online) return { ...sale, face: "worried", says: "The line’s\ngone quiet.", action: buy, message: { text: "Connect to the internet to buy.", trouble: false } };
  const changed = trouble?.kind === "price" ? { text: `The price is now ${coins(price)}.\nNothing was charged.`, trouble: true } : null;
  if (short)
    return {
      ...sale, links: "goals", action: { kind: "short", label: `${grouped(short)} more ${short === 1 ? "coin" : "coins"} needed` },
      ...(changed ? { face: "worried", says: "New price,\nI’m afraid.", message: changed }
        : trouble?.kind === "short" ? { face: "calm", says: "No rush, friend.\nCome back soon.", message: null }
          : { face: "talk", says: spoken(item.description), message: null }),
    };
  if (changed) return { ...sale, face: "worried", says: "New price,\nI’m afraid.", action: buy, message: changed };
  if (trouble?.kind === "unanswered")
    return { ...sale, face: "worried", says: "Hm. Nobody’s\nanswering.", action: buy, message: { text: "Couldn’t reach Wayborn.\nTry again; you won’t be charged twice.", trouble: true } };
  // The server counted fewer coins than this phone knows of; the balance is read again right after.
  if (trouble) return { ...sale, face: "worried", says: "Can’t sell that\none right now.", action: buy, message: { text: "This item can’t be bought right now.\nNothing was charged.", trouble: true } };
  return { ...sale, face: "talk", says: spoken(item.description), action: buy, message: null };
}

/** What stands in the way after asking to buy, or null when the thing is the player's now. */
export function buyTrouble(result: PurchaseResult | null): Trouble | null {
  if (!result) return { kind: "unanswered" };
  if (result.status === "ok" || result.status === "already_owned") return null;
  if (result.status === "insufficient_funds") return { kind: "short" };
  return result.status === "price_changed" ? { kind: "price", price: result.price } : { kind: "unsold" };
}

/** The server doesn't know this thing as the player's: the collection on the phone is out of date. */
export const outOfDate = (result: EquipResult | null) => !!result && ["not_owned", "wrong_slot", "unknown_item"].includes(result.status);

/** Characters that fit one line of the bubble. */
const LINE = 17;
/** An item's description as he says it: broken into the most even lines that fit. */
export function spoken(text: string): string {
  const words = text.split(/\s+/).filter(Boolean);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => line.length));
  const split = (from: number, lines: number): string[][] =>
    lines === 1 ? [[words.slice(from).join(" ")]]
      : words.slice(from + 1).flatMap((_, i) => split(from + 1 + i, lines - 1).map((rest) => [words.slice(from, from + 1 + i).join(" "), ...rest]));
  for (const lines of [1, 2, 3]) {
    const best = split(0, lines).sort((a, b) => longest(a) - longest(b))[0];
    if (best && longest(best) <= LINE) return best.join("\n");
  }
  return text;
}
