// COS-04 Item preview and purchase. The server confirms price, funds and ownership; buying never equips.
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { miniSprite } from "../avatar/sprites";
import { PushedScreen } from "../navigation/TabScreen";
import { AppText, ArtRow, Button, FactRow, FlatRow, HeaderIconButton, InfoNotice, Segmented, TextAction, color, haptics } from "../ui";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { entranceLead } from "../progression/model";
import { LEVEL_ITEMS, PATH_NAMES, signaturePath } from "../progression/rules";
import { CollectionStale } from "../progression/states";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, grouped, shortfall } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import type { PurchaseResult } from "./types";

function outcome(result: PurchaseResult | null): string | null {
  if (!result) return "Couldn't reach Wayborn. Try again; you won't be charged twice.";
  switch (result.status) {
    case "ok":
    case "already_owned":
      return null;
    case "insufficient_funds":
      return `You need ${grouped(result.shortfall)} more coins.`;
    case "price_changed":
      return `The price is now ${grouped(result.price)} coins. Nothing was charged.`;
    default:
      return "This item can't be bought right now. Nothing was charged.";
  }
}

/**
 * The item screen (design/journeys 26, P07 to P09): the item worn in your scene (or your saved look), how it shows on
 * the map, what buying it leaves, and Save appearance or Buy above Close.
 */
export function ItemSheet() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const economy = useEconomy();
  const [view, setView] = useState<"preview" | "equipped">("preview");
  const [buying, setBuying] = useState(false);
  const [bought, setBought] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** Where a save stands: waiting on the server (D07), confirmed (S08) or refused (S04). */
  const [save, setSave] = useState<{ step: "saving"; was: string } | { step: "saved" | "stale" } | null>(null);
  const item = economy.state?.catalog.find((entry) => entry.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const frame = (title: string, children: ReactNode, closeStyle?: object) => (
    <PushedScreen title={title} testID="item-sheet" onBack={close}
      accessory={<HeaderIconButton icon="close" accessibilityLabel="Close" onPress={close} />}>
      {children}
      <View style={[styles.close, closeStyle]}>
        <TextAction label="Close" tone="textPrimary" onPress={close} />
      </View>
    </PushedScreen>
  );

  if (!item) return frame("Item", <OfflineNotice what="this item" />);

  const owned = economy.owned.has(item.id);
  const balance = economy.balance ?? 0;
  const price = item.price ?? 0;
  const short = shortfall(price, balance);
  const look = view === "preview" ? { ...economy.look, [item.slot]: item.id } : economy.look;
  const forSale = item.source === "shop" && item.price !== null;
  /** M10.1 pieces play their entrance when tried on (C02 to C04). */
  const earned = item.source === "level" || item.source === "mastery";
  const equipped = economy.look[item.slot] === item.id;
  const saveLook = async () => {
    setSave({ step: "saving", was: economy.look[item.slot] });
    setMessage(null);
    const result = await economy.equip({ ...economy.look, [item.slot]: item.id });
    if (result?.status === "ok") {
      haptics.confirmed();
      setSave({ step: "saved" });
      return;
    }
    haptics.failure();
    const refused = !!result && ["not_owned", "wrong_slot", "unknown_item"].includes(result.status);
    setSave(refused ? { step: "stale" } : null);
    if (!refused) setMessage("Couldn’t save. Your saved look hasn’t changed.");
  };

  const buy = async () => {
    setBuying(true);
    setMessage(null);
    const result = await economy.purchase(item.id, price);
    setBuying(false);
    setMessage(outcome(result));
    if (result?.status === "ok") {
      haptics.confirmed();
      setBought(true);
    } else haptics.failure();
  };

  const level = LEVEL_ITEMS.find((entry) => entry.id === item.id)?.level;
  const path = signaturePath(item.id);
  const slotName = SLOT_LABELS[item.slot];
  const from = level ? `Level ${level}` : path ? PATH_NAMES[path]
    : item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward"
      : item.source === "shop" ? "Shop" : item.source === "achievement" ? "Achievement" : null;
  // design/journeys P09: a path's signature piece is "Signature | Loopkeeper".
  const source = [path ? "Signature" : slotName, from].filter((part): part is string => !!part);

  if (save) {
    const savedId = save.step === "saving" ? save.was : item.id;
    const was = economy.state?.catalog.find((entry) => entry.id === savedId);
    return frame(item.name, save.step === "stale" ? (
      <CollectionStale onRefreshed={() => setSave(null)} />
    ) : (
      <>
        <View style={styles.scene}>
          <SceneShowcase bleed look={{ ...economy.look, [item.slot]: item.id }} backdrop={economy.backdrop} />
        </View>
        <View style={styles.onMap}>
          {save.step === "saved" ? (
            <ArtRow testID="saved-appearance" art={miniSprite(economy.look)} title="Saved appearance" detail={source}
              note={{ label: "Equipped", tone: "textSuccess" }} height={84} />
          ) : (
            <ArtRow testID="still-equipped" art={miniSprite(economy.look)} title={was?.name ?? savedId} detail="Still equipped" height={84} />
          )}
        </View>
        <View style={styles.actions}>
          {save.step === "saved" ? (
            <Button label="Done" icon="check" onPress={close} testID="save-done" />
          ) : (
            <Button label="Saving appearance…" icon="uploading" variant="secondary" disabled onPress={() => {}} />
          )}
        </View>
      </>
    ));
  }

  const status = owned
    ? equipped ? { label: "Equipped", tone: "textSuccess" as const } : { label: "Owned", tone: "textSuccess" as const }
    : forSale ? { label: `${grouped(price)} coins`, tone: "textAccent" as const }
      : level ? { label: `Level ${level}`, tone: "textAccent" as const } : { label: "Locked", tone: "textSecondary" as const };

  // design/journeys P14: the saved look of an item it doesn't include only explains how to try the item on.
  const savedView = view === "equipped" && !equipped;
  // P15: a shop item the player can't afford yet shows the balance and the coins still needed.
  const unaffordable = !savedView && !owned && forSale && short > 0;

  return frame(item.name, (
    <>
      <View style={styles.shown}>
        <Segmented label="Shown look" value={view} onChange={setView}
          options={[{ value: "preview", label: "Preview" }, { value: "equipped", label: "Saved look" }]} />
      </View>
      <View style={styles.scene}>
        <SceneShowcase bleed look={look} backdrop={economy.backdrop}
          entrance={view === "preview" && earned ? entranceLead(look, economy.progression?.appearance, item.id) : null} />
      </View>
      <View style={styles.onMap}>
        <ArtRow testID={owned ? "item-owned" : "item-on-map"} art={miniSprite(look)} title="On map"
          detail={savedView ? ["Your saved appearance"] : source} note={savedView ? undefined : status} height={84} />
      </View>
      {savedView ? (
        <View style={styles.notice} testID="saved-look-notice">
          <InfoNotice icon="shirt" iconColor={color.info} minHeight={65} text={`Choose Preview to try on the ${item.name}.`} />
        </View>
      ) : owned ? (
        item.source === "founder" ? (
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.after} testID="founder-reward">Yours to keep. Not sold in the shop.</AppText>
        ) : bought ? (
          <AppText variant="explanation" tone="textSecondary" align="center" style={styles.after} testID="item-bought">Purchased. Your saved look hasn’t changed.</AppText>
        ) : path ? (
          <View style={styles.signature}>
            <FlatRow ruled icon="sparkles" title="Colors and entrance" height={56} onPress={() => router.push(`/profile/signature/${item.id}`)} />
          </View>
        ) : null
      ) : unaffordable ? (
        <View style={styles.balance} testID="price-panel">
          <FactRow label="Your balance" value={`${grouped(balance)} coins`} strong={false} />
        </View>
      ) : forSale ? (
        <View style={styles.notice} testID="price-panel">
          <InfoNotice icon="coins" minHeight={65}
            text={short ? `You need ${grouped(short)} more coins. You have ${grouped(balance)}.`
              : `You’ll have ${grouped(balance - price)} coins left. Your current outfit stays equipped.`} />
        </View>
      ) : (
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.after} testID="item-locked">{item.unlockHint ?? "Not for sale"}</AppText>
      )}
      {message ? (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {message}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        {savedView ? null : owned ? (
          <Button label={equipped ? "Equipped" : "Save appearance"} icon="check" disabled={equipped || economy.status !== "ready"}
            onPress={() => void saveLook()} testID="save-item" />
        ) : forSale ? (
          <Button
            testID="buy-item"
            icon={short ? undefined : "coins"}
            variant={short ? "secondary" : "primary"}
            style={short ? styles.needed : undefined}
            label={short ? `${grouped(short)} more coins needed` : `Buy for ${grouped(price)} coins`}
            disabled={short > 0 || economy.status !== "ready"}
            loading={buying}
            onPress={() => void buy()}
          />
        ) : null}
      </View>
    </>
  ), savedView ? styles.savedClose : unaffordable ? styles.shortClose : undefined);
}

// design/journeys 26, P07 to P09 (screen y): the switch at 113, the scene 183 (full width), On map 460 (84 tall), the
// notice or note 568, Colors and entrance 578, the action 700 and Close 765.
const styles = StyleSheet.create({
  shown: { marginTop: 0 },
  scene: { marginTop: 16 },
  onMap: { marginTop: 24 },
  notice: { marginTop: 14, marginHorizontal: -2 },
  after: { marginTop: 14, minHeight: 65, lineHeight: 65 },
  signature: { marginTop: 24 },
  actions: { marginTop: "auto", paddingTop: 12 },
  // Close ends on the home indicator's inset: the pushed screen's 24 pt bottom padding is taken back.
  close: { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 1, marginBottom: -24 },
  // P14: no action; Close at 741. P15: the balance row at 562, the button at 686 and Close at 751.
  savedClose: { marginBottom: 0 },
  balance: { marginTop: 8 },
  // P15 draws the button at full strength: its label already says why it can't be used.
  needed: { opacity: 1 },
  shortClose: { marginBottom: -10 },
});
