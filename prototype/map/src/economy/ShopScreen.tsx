// The Shop as a market stall (design/places shop 01 to 20): the goods hang on the trader's rail, his mirror shows you wearing
// what you tap, and buying and wearing happen under it. Prices, coins, ownership and the saved look are the server's: trying
// something on changes nothing, and buying never changes what you wear.
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, View, type LayoutRectangle } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { hangingCell, isClothes, itemCells, itemHeight } from "../avatar/itemCells";
import { MapTile } from "../avatar/Character";
import { itemIcon, type Wearing } from "../avatar/sprites";
import { putOn, wears } from "../avatar/appearance";
import { useStackLink } from "../navigation/useStackLink";
import { PushedScreen } from "../navigation/TabScreen";
import { PlaceRow, at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { PlaceNavHeader, PlaceScreen, UnderScene, useLargeText, useSceneScale, type PlaceBottom } from "../places/PlaceScreen";
import { CollectionStale } from "../progression/states";
import { audio } from "../audio/audio";
import { AppText, Button, Coin, CoinBalance, Icon, Segmented, Tap, color, haptics, placeThemes, places, useReduceMotion } from "../ui";
import { useEconomy } from "./EconomyProvider";
import { SLOTS, SLOT_LABELS, grouped, shortfall } from "./model";
import { CoinsIn, Flight, HEADER_END, PLAIN_HEADER_END, Shutter, stallArt } from "./StallScene";
import { buyTrouble, coins, outOfDate, priceNow, stallView, type StallView, type Trouble } from "./stall";
import type { CatalogItem, CosmeticSlot } from "./types";

type Filter = "all" | CosmeticSlot;
/** A server from before the separate pieces has no pants or shoes. */
const filtersOf = (items: readonly CatalogItem[]): { value: Filter; label: string }[] => [
  { value: "all", label: "All" },
  ...SLOTS.filter((slot) => (slot !== "pants" && slot !== "shoes") || items.some((item) => item.slot === slot)).map((value) => ({ value, label: SLOT_LABELS[value] })),
];

/** A thing as it is put on. */
const piece = (item: CatalogItem) => ({ slot: item.slot, itemId: item.id });

type Tried = { id: string; trouble: Trouble | null; busy: "buying" | "saving" | null };

/** `opened`: a thing is already on you when the stall opens. The links of Customize name one, or the kind of things they come from. */
export function ShopScreen({ opened }: { opened?: string }) {
  const router = useRouter();
  const link = useStackLink();
  const economy = useEconomy();
  const reduce = useReduceMotion();
  const scale = useSceneScale();
  const params = useLocalSearchParams<{ item?: string; slot?: string; at?: string }>();
  const wanted = opened ?? params.item ?? null;
  const kind: Filter = SLOTS.find((slot) => slot === params.slot) ?? "all";
  const [filter, setFilter] = useState<Filter>(kind);
  const [tried, setTried] = useState<Tried | null>(wanted ? { id: wanted, trouble: null, busy: null } : null);
  const request = `${wanted}:${kind}:${params.at ?? ""}`;
  const [asked, setAsked] = useState(request);
  if (asked !== request) {
    setAsked(request);
    setFilter(kind);
    if (wanted || kind !== "all") setTried(wanted ? { id: wanted, trouble: null, busy: null } : null);
  }
  /** Bought on this visit; also true while the next read is still under way. */
  const [bought, setBought] = useState<readonly string[]>([]);
  const [flight, setFlight] = useState<{ item: CatalogItem; hook: { x: number; y: number }; back: boolean } | null>(null);
  const [hops, setHops] = useState(0);
  const [stale, setStale] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [shutter, setShutter] = useState<"open" | "half" | "down">(economy.state ? "open" : "half");
  const waiting = economy.status === "offline" ? "down" : "half";
  if (!economy.state && shutter !== waiting) setShutter(waiting);

  const goods = (economy.state?.catalog ?? []).filter((item) => item.source === "shop" && item.price !== null);
  const item = goods.find((entry) => entry.id === tried?.id) ?? null;
  const isOwned = (entry: CatalogItem) => economy.owned.has(entry.id) || bought.includes(entry.id);
  const online = economy.status === "ready";
  const balance = economy.balance ?? 0;
  const view = stallView({
    trying: item && tried ? { item, owned: isOwned(item), worn: wears(economy.look, piece(item)), bought: bought.includes(item.id), busy: tried.busy, trouble: tried.trouble } : null,
    balance, online, everythingOwned: goods.length > 0 && goods.every(isOwned),
  });
  const wearing = item ? putOn(economy.look, piece(item)) : economy.look;
  // On the rail: where each thing hangs, and how far the rail is scrolled.
  const rail = useRef<Rail>({ x: 0, boxes: new Map() });
  /** The middle of a thing on its hook, or null when it is scrolled away or on another rail. */
  const hookOf = (id: string) => {
    const box = rail.current.boxes.get(id);
    if (!box) return null;
    const x = RAIL[0] * scale + box.x - rail.current.x + box.width / 2;
    return x > RAIL[0] * scale && x < (RAIL[0] + RAIL[2]) * scale ? { x, y: (RAIL[1] + RAIL[3] - HEADER_END - 30) * scale - TAG } : null;
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  // The shutter goes up once per visit, and the trader greets the player after it.
  const opens = !!economy.state;
  useEffect(() => {
    if (!opens) return;
    audio.play("shutter-up");
    audio.play("voice-trader-soft");
    return () => audio.silence("voice-trader-soft");
  }, [opens]);

  if (stale)
    return (
      <PushedScreen place="camp" title="Shop" testID="shop-screen" onBack={back}>
        <CollectionStale onRefreshed={() => setStale(false)} />
      </PushedScreen>
    );

  const tryOn = (entry: CatalogItem) => {
    if (tried?.id === entry.id) return;
    haptics.primaryAction();
    audio.play("try-on");
    const hook = hookOf(entry.id);
    if (hook && !reduce && !wears(economy.look, piece(entry))) setFlight({ item: entry, hook, back: false });
    setTried({ id: entry.id, trouble: null, busy: null });
  };
  const takeOff = () => {
    haptics.selection();
    const hook = item && hookOf(item.id);
    if (item && hook && !reduce) setFlight({ item, hook, back: true });
    setTried(null);
  };
  /** Only the thing the answer is about: something else may be on by then. */
  const answered = (id: string, trouble: Trouble | null) => setTried((now) => (now?.id === id ? { id, trouble, busy: null } : now));
  const buy = async (entry: CatalogItem) => {
    if (tried?.busy) return;
    setTried({ id: entry.id, trouble: tried?.trouble ?? null, busy: "buying" });
    const result = await economy.purchase(entry.id, priceNow(entry, tried?.trouble ?? null));
    if (result?.status === "ok") {
      haptics.confirmed();
      audio.play("buy");
      audio.play("voice-trader-soft");
      setBought((now) => [...now, entry.id]);
    } else if (result?.status !== "already_owned") {
      haptics.failure();
      audio.play("not-now");
    }
    answered(entry.id, buyTrouble(result));
  };
  const wear = async (entry: CatalogItem) => {
    if (tried?.busy) return;
    setTried({ id: entry.id, trouble: null, busy: "saving" });
    const result = await economy.equip(putOn(economy.look, piece(entry)));
    answered(entry.id, result?.status === "ok" || outOfDate(result) ? null : { kind: "unsaved" });
    if (result?.status === "ok") {
      haptics.confirmed();
      audio.play("wear-it");
      setHops((now) => now + 1);
      return;
    }
    haptics.failure();
    audio.play("not-now");
    if (outOfDate(result)) setStale(true);
  };
  const changeFilter = (next: Filter) => {
    rail.current = { x: 0, boxes: new Map() };
    setFilter(next);
  };
  const retry = async () => {
    setRetrying(true);
    await economy.refresh();
    setRetrying(false);
  };

  const open = !!economy.state;
  return (
    <PlaceScreen testID="shop-screen" place="market" headerPlace="marketHeader" ground={places.market}
      art={stallArt({
        stall: open ? "open" : waiting === "down" ? "closed" : "opening", face: view.face, says: view.says, hops,
        // A thing on its way isn't on you yet.
        look: flight && !flight.back ? economy.look : wearing,
      })}
      header={
        <PlaceNavHeader title="Shop" onBack={back} tight accessory={<CoinBalance size="place" balance={economy.balance} onPress={() => link("wallet", "/profile/wallet")} />}>
          {open ? <Segmented label="Item type" options={filtersOf(goods)} value={filter} onChange={changeFilter} /> : null}
        </PlaceNavHeader>
      }>
      {(bottom) => open ? (
        <>
          <Goods key={filter} boxes={() => rail.current.boxes} onScrolled={(x) => { rail.current.x = x; }} goods={goods.filter((entry) => filter === "all" || entry.slot === filter)} all={filter === "all"} isOwned={isOwned} balance={balance}
            chosen={item?.id ?? null} busy={!!tried?.busy} onTry={tryOn}
            offHook={(id) => flight?.item.id === id || SLOTS.some((slot) => wears(wearing, { slot, itemId: id }))} />
          <Counter view={view} item={item} look={wearing} bottom={bottom} onTakeOff={takeOff} onBuy={() => item && void buy(item)} onWear={() => item && void wear(item)}
            onShort={() => setTried((now) => now && { ...now, trouble: { kind: "short" } })}
            onCollection={() => link("collection", "/profile/collection")} onCoins={() => link("wallet", "/profile/wallet")} onGoals={() => router.push("/goals")} />
          {flight ? <Flight key={`${flight.item.id}:${flight.back}`} id={flight.item.id} slot={flight.item.slot} hook={flight.hook} back={flight.back} onEnd={() => setFlight(null)} /> : null}
          {bought.length ? <CoinsIn key={bought.length} /> : null}
          {shutter === "open" ? null : <Shutter from={shutter} onEnd={() => setShutter("open")} />}
        </>
      ) : (
        <UnderScene from={waiting === "down" ? 562 : 566} headerEnd={PLAIN_HEADER_END} bottom={bottom}>
          <View testID="economy-state" accessibilityLiveRegion="polite" style={styles.state}>
            <AppText variant="messageTitle" align="center" accessibilityRole="header">{waiting === "down" ? "Can’t reach Wayborn" : "Loading…"}</AppText>
            <AppText variant="sheetRow" tone="textSecondary" align="center" style={styles.stateLine}>
              {waiting === "down" ? "Connect to the internet to load the shop.\nYour adventures stay saved." : "Getting the shop from Wayborn."}
            </AppText>
          </View>
          {waiting === "down" ? <Button variant="secondary" label="Try again" icon="retry" loading={retrying} onPress={() => void retry()} style={[styles.action, styles.again]} /> : null}
        </UnderScene>
      )}
    </PlaceScreen>
  );
}

const RAIL = [24, 216, 340, 118] as const;
const TAG = 42;

type Rail = { x: number; boxes: Map<string, LayoutRectangle> };

/** The rail. One hanging thing with its tag is one button; what you have on in the mirror is off its hook. */
function Goods({ goods, boxes, onScrolled, all, isOwned, balance, chosen, busy, offHook, onTry }: {
  goods: readonly CatalogItem[]; boxes: () => Rail["boxes"]; onScrolled: (x: number) => void; all: boolean; isOwned: (item: CatalogItem) => boolean; balance: number; chosen: string | null; busy: boolean;
  offHook: (id: string) => boolean; onTry: (item: CatalogItem) => void;
}) {
  const scale = useSceneScale();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const shown = useRef(false);
  // On a rail of one kind the tags are equally wide, and the things hang in the middle.
  const long = (entry: CatalogItem) => entry.name.length > 12;
  const wide = !all && goods.some(long);
  return (
    <View style={[at(scale, RAIL[0], RAIL[1] - HEADER_END, RAIL[2], RAIL[3]), styles.rail]}>
      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} testID="shop-rail" scrollEventThrottle={16}
        onScroll={(event) => onScrolled(event.nativeEvent.contentOffset.x)}
        onContentSizeChange={() => {
          // Opened with something on: its hook comes into view once.
          const box = chosen && !shown.current ? boxes().get(chosen) : null;
          if (!box) return;
          shown.current = true;
          if (box.x + box.width > RAIL[2] * scale) scroller.current?.scrollTo({ x: box.x + box.width / 2 - (RAIL[2] * scale) / 2, animated: false });
        }}
        contentContainerStyle={[styles.goods, all ? styles.goodsAll : [styles.goodsOne, { gap: goods.length > 2 ? 12 : 8 }]]}>
        {goods.map((entry) => {
          const owned = isOwned(entry);
          const price = entry.price ?? 0;
          const short = owned ? 0 : shortfall(price, balance);
          const cells = itemCells(entry.id);
          const cell = hangingCell(entry.id);
          const size = cells * cell * scale;
          // Clothes start at the hook. Hats hang a little higher, so a wide brim clears its tag.
          const middle = isClothes(entry.id) ? Math.min(40, 56 - (itemHeight(entry.id) * cell) / 2) : cells > 21 ? 38 : cells > 17 ? 36 : 30;
          const on = chosen === entry.id;
          return (
            <Tap key={entry.id} testID={`shop-${entry.id}`} press="control" disabled={busy} accessibilityRole="button" accessibilityHint="Tries it on in the mirror"
              accessibilityState={{ selected: on, disabled: busy }} aria-selected={on}
              accessibilityLabel={`${entry.name}, ${SLOT_LABELS[entry.slot]}, ${owned ? "owned" : `${coins(price)}${short ? `, ${grouped(short)} more needed` : ""}`}`}
              onLayout={(event) => void boxes().set(entry.id, event.nativeEvent.layout)}
              onPress={() => onTry(entry)}
              style={[styles.thing, { height: RAIL[3] * scale, minWidth: wide || long(entry) ? 110 : 95 }]}>
              <View style={styles.hook} />
              <View style={styles.hanging}>
                <Image source={itemIcon(entry.id)} resizeMode="contain" accessibilityIgnoresInvertColors
                  style={[{ width: size, height: size, marginBottom: middle * scale - size / 2 }, pixelated, offHook(entry.id) && styles.gone]} />
              </View>
              <View style={[styles.tag, on && styles.tagOn]}>
                <AppText variant="nameTag" tone="textInk" chrome numberOfLines={1}>{entry.name}</AppText>
                <View style={styles.price}>
                  {owned ? <Icon name="check" size={13} color={color.textInkOwned} /> : <Coin size={13} />}
                  <AppText variant="noteKicker" tone={owned ? "textInkOwned" : "textInk"} chrome>{owned ? "Owned" : grouped(price)}</AppText>
                </View>
              </View>
            </Tap>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** The words and the one action under the stall. */
function Counter({ view, item, look, bottom, onTakeOff, onBuy, onWear, onShort, onCollection, onCoins, onGoals }: {
  view: StallView; item: CatalogItem | null; look: Wearing; bottom: PlaceBottom;
  onTakeOff: () => void; onBuy: () => void; onWear: () => void; onShort: () => void; onCollection: () => void; onCoins: () => void; onGoals: () => void;
}) {
  const large = useLargeText();
  const { action, message } = view;
  const off = view.takeOff ? (
    <Tap testID="take-off" press="control" accessibilityRole="button" accessibilityLabel={`Take off ${item?.name ?? ""}`.trim()} onPress={onTakeOff} style={large ? [styles.plate, styles.off] : styles.takeOff}>
      <AppText variant={large ? "secondaryButton" : "rowTitle"} chrome>Take off</AppText>
    </Tap>
  ) : null;
  return (
    <UnderScene from={556} headerEnd={HEADER_END} bottom={bottom} style={styles.under}>
      <View style={styles.what}>
        <View style={styles.now} testID="trying-on" accessible accessibilityLiveRegion="polite"
          // His line comes once, after the words.
          accessibilityLabel={`${view.title}. ${view.note}. The trader says: ${view.says.replaceAll("\n", " ")}`}>
          <MapTile look={look} />
          <View style={styles.words}>
            <AppText variant="gearTitle">{view.title}</AppText>
            <AppText variant="stripLine" tone={view.good ? "textSuccess" : "textSecondary"} testID="trying-note">{view.note}</AppText>
          </View>
        </View>
        {large ? null : off}
      </View>
      {action?.kind === "buy" ? (
        <Button testID="buy-item" label={action.label} art={action.enabled ? <Coin size={20} /> : undefined} variant={action.enabled ? "primary" : "secondary"} disabled={!action.enabled} onPress={onBuy}
          style={[styles.action, styles.first, !action.enabled && styles.quiet]} />
      ) : action?.kind === "wear" ? (
        <Button testID="save-item" label="Wear it now" icon="shirt" loading={action.saving} disabled={!action.enabled} variant={action.enabled ? "primary" : "secondary"} onPress={onWear}
          style={[styles.action, styles.first, !action.enabled && styles.quiet]} />
      ) : action?.kind === "short" ? (
        // Nothing to press here; whoever taps it anyway gets a kind word.
        <Tap testID="buy-item" accessibilityRole="text" accessibilityLabel={action.label} onPress={onShort} style={[styles.plate, styles.first]}>
          <AppText variant="secondaryButton" chrome>{action.label}</AppText>
        </Tap>
      ) : action?.kind === "buying" ? (
        <View testID="buy-item" accessible accessibilityRole="button" accessibilityState={{ disabled: true, busy: true }} accessibilityLabel="Buying…" style={[styles.plate, styles.first]}>
          <ActivityIndicator color={color.textPrimary} />
          <AppText variant="secondaryButton" chrome>Buying…</AppText>
        </View>
      ) : null}
      {large ? off : null}
      {message ? (
        <AppText testID="stall-message" accessibilityRole={message.trouble ? "alert" : undefined} accessibilityLiveRegion="polite" variant="headNote" tone={message.trouble ? "textDanger" : "textSecondary"} align="center" style={styles.message}>
          {message.text}
        </AppText>
      ) : null}
      {view.links === "ways" ? (
        <View style={styles.ways}>
          <PlaceRow testID="open-collection" icon="backpack" title="Collection" onPress={onCollection} />
          <PlaceRow testID="open-coins" icon="history" title="Coin history" rule={false} onPress={onCoins} />
        </View>
      ) : view.links === "goals" ? (
        <View style={styles.goals}><PlaceRow testID="open-goals" icon="flag" title="Earn coins with goals" rule={false} onPress={onGoals} /></View>
      ) : null}
    </UnderScene>
  );
}

const plate = { minHeight: 50, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 14, backgroundColor: placeThemes.market.surface } as const;
// design/places shop 01 to 20 (frame y): the rail 216 to 334, the words 556 to 604, the action 616, a message or the goals
// row 682, or the two ways on 620 and 672.
const styles = StyleSheet.create({
  rail: { overflow: "hidden" },
  goods: { flexGrow: 1 },
  goodsAll: { gap: 6, paddingHorizontal: 4 },
  goodsOne: { justifyContent: "center", paddingHorizontal: 4 },
  thing: { alignItems: "center" },
  hook: { position: "absolute", top: 2, width: 4, height: 14, backgroundColor: places.priceTag.hook },
  hanging: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  gone: { opacity: 0.18 },
  tag: { alignSelf: "stretch", minHeight: TAG, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", borderRadius: 6, borderWidth: 2, borderColor: places.priceTag.edge, backgroundColor: places.priceTag.paper },
  tagOn: { backgroundColor: places.priceTag.chosen },
  price: { flexDirection: "row", alignItems: "center", gap: 5 },
  // The rail behind it stays within reach.
  under: { pointerEvents: "box-none" },
  what: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  now: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, gap: 1 },
  takeOff: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: placeThemes.market.surface },
  action: { minHeight: 50 },
  first: { marginTop: 12 },
  plate,
  off: { marginTop: 10 },
  /** Says why it can't be pressed, at full strength. */
  quiet: { opacity: 1, backgroundColor: placeThemes.market.surface },
  message: { marginTop: 16, lineHeight: 20 },
  ways: { marginTop: 16, gap: 4 },
  goals: { marginTop: 16 },
  state: { gap: 6 },
  stateLine: { lineHeight: 22 },
  again: { marginTop: 24 },
});
