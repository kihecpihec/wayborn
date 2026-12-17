// COS-04 Item preview and purchase. The server confirms price, funds and ownership; buying never equips.
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { miniSprite } from "../avatar/sprites";
import { AppText, Button, CoinAmount, FlatRow, GlassRoundButton, Rule, Segmented, haptics } from "../ui";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { entranceLead } from "../progression/model";
import { LEVEL_ITEMS, PATH_NAMES, signaturePath } from "../progression/rules";
import { CollectionStale } from "../progression/states";
import { useEconomy } from "./EconomyProvider";
import { SLOT_LABELS, grouped, shortfall } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { SheetFrame } from "./SheetFrame";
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

export function ItemSheet() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const economy = useEconomy();
  const [view, setView] = useState<"preview" | "equipped">("preview");
  const [buying, setBuying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  /** Where an earned item's save stands: waiting on the server (D07), confirmed (S08) or refused (S04). */
  const [save, setSave] = useState<{ step: "saving"; was: string } | { step: "saved" | "stale" } | null>(null);
  const item = economy.state?.catalog.find((entry) => entry.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  if (!item)
    return (
      <SheetFrame testID="item-sheet">
        <OfflineNotice what="this item" />
        <Button variant="secondary" label="Close" onPress={close} />
      </SheetFrame>
    );

  const owned = economy.owned.has(item.id);
  const balance = economy.balance ?? 0;
  const price = item.price ?? 0;
  const short = shortfall(price, balance);
  const look = view === "preview" ? { ...economy.look, [item.slot]: item.id } : economy.look;
  const forSale = item.source === "shop" && item.price !== null;
  /** M10.1 pieces are tried on and saved from their own sheet (C02 to C04). */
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
    if (result?.status === "ok") haptics.confirmed();
    else haptics.failure();
  };

  const level = LEVEL_ITEMS.find((entry) => entry.id === item.id)?.level;
  const path = signaturePath(item.id);
  const slotName = SLOT_LABELS[item.slot];
  const from = level ? `Level ${level}` : path ? PATH_NAMES[path]
    : item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward"
      : item.source === "shop" ? "Shop" : item.source === "achievement" ? "Achievement" : null;
  const source = [slotName, from].filter(Boolean).join("  ·  ");
  const head = (
    <View style={styles.head}>
      <AppText variant="sheetTitle" accessibilityRole="header" style={styles.grow} numberOfLines={2}>
        {item.name}
      </AppText>
      <GlassRoundButton icon="close" accessibilityLabel="Close" onPress={close} />
    </View>
  );
  /** The map sprite of a look, as the proof beside a row. */
  const onMap = (worn: typeof economy.look) => (
    <Image source={miniSprite(worn)} resizeMode="contain" style={styles.proof} accessibilityIgnoresInvertColors />
  );

  if (save) {
    const savedId = save.step === "saving" ? save.was : item.id;
    const was = economy.state?.catalog.find((entry) => entry.id === savedId);
    return (
      <SheetFrame testID="item-sheet" scroll>
        {head}
        {save.step === "stale" ? (
          <CollectionStale onRefreshed={() => setSave(null)} />
        ) : (
          <>
            <SceneShowcase containerStyle={styles.scene} look={{ ...economy.look, [item.slot]: item.id }} backdrop={economy.backdrop} />
            {save.step === "saved" ? (
              <FlatRow testID="saved-appearance" leading={onMap(economy.look)} title="Saved appearance" detail={source}
                value="Equipped" valueTone="textSuccess" height={72} />
            ) : (
              <FlatRow testID="still-equipped" leading={onMap(economy.look)} title={was?.name ?? savedId} detail="Still equipped" height={72} />
            )}
            {save.step === "saved" ? (
              <Button label="Done" icon="check" onPress={close} testID="save-done" />
            ) : (
              <Button label="Saving appearance…" icon="uploading" variant="secondary" disabled onPress={() => {}} />
            )}
          </>
        )}
      </SheetFrame>
    );
  }

  const status = owned
    ? equipped ? { value: "Equipped", tone: "textSuccess" as const } : { value: "Owned", tone: "textSuccess" as const }
    : forSale ? { value: "In shop", tone: "textAccent" as const } : { value: "Locked", tone: "textSecondary" as const };

  return (
    <SheetFrame testID="item-sheet" scroll>
      {head}
      <SceneShowcase
        containerStyle={styles.scene}
        look={look}
        backdrop={economy.backdrop}
        entrance={view === "preview" && earned ? entranceLead(look, economy.progression?.appearance, item.id) : null}
      />
      <View style={styles.shown}>
        <Segmented
          label="Shown look"
          value={view}
          onChange={setView}
          options={[
            { value: "preview", label: "Preview" },
            { value: "equipped", label: "Saved look" },
          ]}
        />
      </View>
      <View style={styles.onMap}>
        <FlatRow testID={owned ? "item-owned" : "item-on-map"} leading={onMap(look)} title="On map" detail={source}
          value={status.value} valueTone={status.tone} height={72} />
      </View>
      {owned ? (
        item.source === "founder" ? (
          <AppText variant="fieldValue" tone="textSecondary" testID="founder-reward">Yours to keep. Not sold in the shop.</AppText>
        ) : null
      ) : forSale ? (
        <View testID="price-panel">
          <Rule />
          <View style={styles.line}>
            <AppText variant="listTitle" style={styles.grow}>Price</AppText>
            <CoinAmount amount={price} />
          </View>
          <View style={styles.line}>
            <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>Your coins</AppText>
            <AppText variant="coinValue" tone="textSecondary">{grouped(balance)}</AppText>
          </View>
          <View style={styles.line}>
            <AppText variant="rowValue" tone="textSecondary" style={styles.grow}>{short ? "Still needed" : "After purchase"}</AppText>
            <AppText variant="coinValue">{grouped(short || balance - price)}</AppText>
          </View>
          <AppText variant="rowValue" tone="textSecondary">Appearance only. Buying does not equip it.</AppText>
        </View>
      ) : (
        <AppText variant="fieldValue" tone="textSecondary" testID="item-locked">{item.unlockHint ?? "Not for sale"}</AppText>
      )}
      {message ? (
        <AppText accessibilityRole="alert" tone="textDanger" align="center">
          {message}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        {owned ? (
          <>
            {earned ? (
              <Button label={equipped ? "Equipped" : "Save appearance"} icon="check" disabled={equipped || economy.status !== "ready"}
                onPress={() => void saveLook()} testID="save-item" />
            ) : null}
            {path ? (
              <Button variant="secondary" label="Colors and entrance" icon="sparkles" onPress={() => {
                close();
                router.push(`/profile/signature/${item.id}`);
              }} />
            ) : null}
            {earned ? null : (
              <Button label="Customize" accessibilityLabel="Customize avatar" icon="shirt" onPress={() => {
                close();
                router.push("/profile/customize");
              }} />
            )}
          </>
        ) : forSale ? (
          <Button
            testID="buy-item"
            label={short ? `${grouped(short)} more coins needed` : `Buy for ${grouped(price)} coins`}
            disabled={short > 0 || economy.status !== "ready"}
            loading={buying}
            onPress={() => void buy()}
          />
        ) : null}
      </View>
    </SheetFrame>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
  scene: { marginTop: 21 },
  shown: { marginTop: 11 },
  onMap: { marginTop: 27 },
  proof: { width: 52, height: 60, marginLeft: 4, marginRight: 11 },
  line: { flexDirection: "row", alignItems: "center", minHeight: 36 },
  actions: { marginTop: "auto", paddingTop: 12, gap: 10 },
});
