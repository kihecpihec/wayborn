// One receipt for everything newly granted (R03, R05, L02, L07). Skippable; closing it only marks it seen.
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { SLOT_LABELS, grouped } from "../economy/model";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { AppText, Button, Capsule, GlassRoundButton, NavHeader, ProgressTrack, color, haptics, layout, radius } from "../ui";
import { grantIcon } from "./LevelScreens";

import {
  buildReceipt, countLabel, dailyGoalsClosed, dayName, honorName, levelProgress, numberRanges, receiptCounts, receiptTitle, utcDay,
  type Receipt,
} from "./model";
import { Group, ItemStage, Reveal, RewardRow } from "./parts";
import { BACKDROP_NAMES, PATHS, PATH_NAMES, SIGNATURES, signaturePath } from "./rules";

const COIN = require("../../assets/ui/coin.png");

export function ReceiptScreen() {
  const router = useRouter();
  const economy = useEconomy();
  const pending = buildReceipt(economy.progression?.receipts ?? []);
  // The receipt on screen stays put even if another grant arrives behind it.
  const [receipt] = useState<Receipt | null>(pending);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  const acknowledge = economy.acknowledge;
  const through = receipt?.through;
  const buzzed = useRef(false);
  useEffect(() => {
    if (!buzzed.current && through) haptics.confirmed();
    buzzed.current = true;
    // Any way of leaving (button, close, swipe) marks exactly what was shown.
    return () => {
      if (through) void acknowledge(through);
    };
  }, [acknowledge, through]);
  if (!receipt) return null;

  const name = (id: string) => economy.state?.catalog.find((item) => item.id === id)?.name ?? id;
  const slot = (id: string) => economy.state?.catalog.find((item) => item.id === id)?.slot ?? "outfit";
  const signaturesOnly = receipt.items.length > 0 && receipt.items.every((id) => signaturePath(id));
  // L02 one item from one level, R03 signature items, L07 several levels in one sync, R05 the first retroactive grant.
  const single = !receipt.past && receipt.levels.length <= 1 && receipt.items.length === 1 && !receipt.backdrops.length && !receipt.honors.length ? receipt.items[0] : null;
  const wearing = single ? [single] : !receipt.past && !receipt.levels.length && signaturesOnly ? receipt.items : null;
  const preview = wearing ? wearing.reduce((look, id) => ({ ...look, [slot(id)]: id }), economy.look) : null;
  const climbed = !receipt.past && receipt.levels.length > 1;
  const icons = [...receipt.items.map(itemIcon), ...receipt.honors.filter((g) => g.kind === "crest").map(grantIcon), ...receipt.backdrops.map((id) => BACKDROP_THUMBS[id])];
  const levelUp = single && receipt.levels.length === 1 && economy.progression ? levelProgress(economy.progression.xp, economy.progression.level) : null;
  const go = (path: string, params?: Record<string, string>) => {
    router.back();
    router.push(params ? { pathname: path as "/profile/customize", params } : (path as "/profile"));
  };
  const { paths } = receipt;
  const honorPaths = [...new Set(receipt.honors.flatMap((g) => PATHS.filter((path) => path === g.ref).map((path) => PATH_NAMES[path])))];

  // T08: an adventure from an earlier day was only now confirmed and moved a mastery path.
  if (receipt.late !== null && paths.length && economy.progression) {
    const { serverNow } = economy.progression;
    const day = dayName(receipt.late, utcDay(serverNow));
    const signature = receipt.items.find((id) => signaturePath(id));
    const piece = signature ? SIGNATURES[signaturePath(signature)!].name.split(" ").at(-1)!.toLowerCase() : null;
    const worn = receipt.items.reduce((look, id) => ({ ...look, [slot(id)]: id }), economy.look);
    return (
      <SafeAreaView style={styles.safe} testID="receipt-screen">
        <ScrollView contentContainerStyle={styles.content}>
          <NavHeader title={paths.length === 1 ? PATH_NAMES[paths[0]] : "Mastery"} onBack={close} />
          <View>
            <CharacterShowcase look={worn} backdrop={economy.backdrop} height={215} footInset={32} cell={5.5}
              entrance={signature ? signature : null}>
              <Capsule tone="success" label="Confirmed" style={styles.chip} />
            </CharacterShowcase>
            <Reveal />
          </View>
          <AppText variant="goalsTitle" tone="textAccent" accessibilityRole="header">{`Day ${receipt.days}`}</AppText>
          <AppText variant="body" tone="textSecondary" testID="receipt-late">
            {`Your ${receipt.word} from ${day} just synced. It counts toward ${day}’s mastery.`}
          </AppText>
          <Group testID="receipt-rewards">
            {receipt.items.map((id, i) => (
              <RewardRow key={id} divided={i > 0} image={itemIcon(id)} title={name(id)}
                detail={signaturePath(id) ? "Signature · Unlocked" : "Equipment · Unlocked"} onPress={() => go(`/item/${id}`)} />
            ))}
            {receipt.honors.map((grant, i) => (
              <RewardRow key={grant.key} divided={i > 0 || receipt.items.length > 0} image={grantIcon(grant)} title={honorName(grant.key)}
                detail={grant.kind === "crest" ? "Crest earned" : "Honor · Unlocked"} />
            ))}
            {receipt.backdrops.map((id) => (
              <RewardRow key={id} divided image={BACKDROP_THUMBS[id]} title={BACKDROP_NAMES[id]} detail="Backdrop · Unlocked"
                onPress={() => go("/profile/customize", { section: "backdrops" })} />
            ))}
            {receipt.coins ? <RewardRow divided image={COIN} title={`${grouped(receipt.coins)} Coins`} detail="Already in your wallet" /> : null}
          </Group>
          <AppText variant="body" tone="textSecondary">
            {`${dailyGoalsClosed(receipt.late, serverNow) ? `${day}’s daily goal has closed. ` : ""}${
              piece ? `Your new ${piece} is already in your collection.` : "Your new rewards are already saved."}`}
          </AppText>
        </ScrollView>
        <View style={styles.action}>
          {signature ? (
            <Button label={`Preview ${piece}`} icon="owned" onPress={() => go(`/item/${signature}`)} />
          ) : (
            <Button label="View collection" icon="owned" onPress={() => go("/profile/collection")} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const rows: (Omit<ComponentProps<typeof RewardRow>, "divided"> & { id: string })[] = receipt.past
    ? [
        ...(receipt.items.length ? [{ id: "items", image: itemIcon(receipt.items.at(-1)!), title: countLabel(receipt.items.length, "new item"),
          detail: receipt.items.length > 3 ? `${name(receipt.items[0])} through ${name(receipt.items.at(-1)!)}` : receipt.items.map(name).join(", "), onPress: () => go("/profile/past-rewards") }] : []),
        ...(receipt.backdrops.length ? [{ id: "backdrops", image: BACKDROP_THUMBS[receipt.backdrops[0]], title: countLabel(receipt.backdrops.length, "backdrop"),
          detail: receipt.backdrops.map((id) => BACKDROP_NAMES[id]).join(", "), onPress: () => go("/profile/customize", { section: "backdrops" }) }] : []),
        ...(receipt.honors.length ? [{ id: "honors", image: grantIcon(receipt.honors[0]), title: countLabel(receipt.honors.length, "honor"),
          detail: honorPaths.join(", ") || "Crest", onPress: () => go("/profile/past-rewards") }] : []),
      ]
    : [
        // Several levels list their equipment above the coin breakdown, so it is not repeated here.
        ...receipt.items.map((id) => {
          const path = signaturePath(id);
          return { id, image: itemIcon(id), title: name(id), detail: path ? PATH_NAMES[path] : "Equipment", onPress: () => go(`/item/${id}`) };
        }),
        ...receipt.backdrops.map((id) => ({ id: `backdrop-${id}`, image: BACKDROP_THUMBS[id], title: BACKDROP_NAMES[id], detail: "Backdrop",
          onPress: () => go("/profile/customize", { section: "backdrops" }) })),
        ...receipt.honors.map((grant) => ({ id: grant.key, image: grantIcon(grant), title: honorName(grant.key), detail: grant.kind === "crest" ? "Crest earned" : "Honor" })),
        ...receipt.patches.map((level) => ({ id: `patch-${level}`, image: SYMBOL_ICONS.expedition, title: `Expedition ${level} patch`, detail: `Level ${level}` })),
      ];
  const coinRows = climbed && receipt.coins ? [
    ...(receipt.coins > receipt.achievementCoins ? [{ title: `Levels ${numberRanges(receipt.levels.filter((n) => !(receipt.achievementCoins && (n === 5 || n === 10))))}`, coins: receipt.coins - receipt.achievementCoins }] : []),
    ...(receipt.achievementCoins ? [{ title: "Level achievements", coins: receipt.achievementCoins }] : []),
  ] : [];

  return (
    <SafeAreaView style={styles.safe} testID="receipt-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.closeRow}>
          <GlassRoundButton icon="close" accessibilityLabel="Close" onPress={close} />
        </View>
        <AppText variant={receipt.past ? "windowHeading" : "goalsTitle"} tone={receipt.past ? "textPrimary" : "textAccent"} align="center" accessibilityRole="header">
          {receiptTitle(receipt)}
        </AppText>
        {receipt.past && receipt.coins ? <AppText variant="totalReward" tone="textAccent" align="center" testID="receipt-coins">{`+${grouped(receipt.coins)} Coins`}</AppText> : null}
        {climbed ? <AppText variant="cardTitle" align="center">{`${receipt.levels.length} levels in one sync`}</AppText> : null}
        <View>
          {preview ? (
            <CharacterShowcase look={preview} backdrop={economy.backdrop} height={230} footInset={30} cell={6}>
              <Capsule tone="accent" label="Preview" style={styles.chip} />
            </CharacterShowcase>
          ) : (
            <ItemStage images={icons.length ? icons.slice(-3) : [receipt.patches.length ? SYMBOL_ICONS.expedition : grantIcon(receipt.honors[0])]} backdrop={economy.backdrop} height={170} label="New rewards" />
          )}
          <Reveal />
        </View>
        {single ? (
          <>
            <AppText variant="title" align="center">{name(single)}</AppText>
            {receipt.levels.length ? <AppText variant="link" tone="textSuccess" align="center">{`Level ${receipt.levels.at(-1)} · ${SLOT_LABELS[slot(single)]} unlocked`}</AppText> : null}
            {levelUp && economy.progression ? (
              <View style={styles.panel}>
                <View style={styles.line}>
                  <AppText variant="cardTitle" tone="textAccent" style={styles.grow}>{`${grouped(economy.progression.xp - levelUp.start)} / ${grouped(levelUp.end - levelUp.start)} XP`}</AppText>
                  {receipt.coins ? <AppText variant="link" tone="textAccent" testID="receipt-coins">{`+${grouped(receipt.coins)} Coins`}</AppText> : null}
                </View>
                <ProgressTrack value={economy.progression.xp - levelUp.start} max={levelUp.end - levelUp.start} label={`${grouped(levelUp.remaining)} XP to level ${levelUp.next}`} />
                <AppText variant="caption" tone="textSecondary">{`${grouped(levelUp.remaining)} XP to level ${levelUp.next}`}</AppText>
              </View>
            ) : receipt.coins ? (
              <AppText variant="link" tone="textAccent" align="center" testID="receipt-coins">{`+${grouped(receipt.coins)} Coins`}</AppText>
            ) : null}
            <AppText variant="link" tone="textSecondary" align="center">Your saved look hasn’t changed.</AppText>
          </>
        ) : (
          <>
            {climbed && receipt.items.length ? <AppText variant="cardTitle" align="center">{receipt.items.map(name).join("  +  ")}</AppText> : null}
            {coinRows.length ? (
              <>
                <AppText variant="cardTitle" testID="receipt-coins">{`${grouped(receipt.coins)} Coins added`}</AppText>
                <Group>
                  {coinRows.map((row, i) => (
                    <RewardRow key={row.title} divided={i > 0} title={row.title} trailing={{ text: `+${grouped(row.coins)}`, tone: "textAccent" }} />
                  ))}
                </Group>
              </>
            ) : !receipt.past && receipt.coins ? (
              <AppText variant="totalReward" tone="textAccent" align="center" testID="receipt-coins">{`+${grouped(receipt.coins)} Coins`}</AppText>
            ) : null}
            <AppText variant="cardTitle" align={receipt.past ? "left" : "center"}>
              {receipt.past ? "Added to your collection" : receiptCounts(receipt).join(" · ")}
            </AppText>
            {rows.length ? (
              <Group testID="receipt-rewards">
                {rows.map(({ id, ...row }, i) => <RewardRow key={id} divided={i > 0} {...row} />)}
              </Group>
            ) : null}
            <AppText variant="link" tone="textSecondary" align="center">
              {receipt.past ? "We only added what was missing. Your saved look hasn’t changed." : "Already in your collection and wallet."}
            </AppText>
          </>
        )}
      </ScrollView>
      <View style={styles.action}>
        {single ? (
          <Button label="Try it on" icon="shirt" onPress={() => go(`/item/${single}`)} />
        ) : receipt.past ? (
          <Button label="Review rewards" icon="history" onPress={() => go("/profile/past-rewards")} />
        ) : (
          <Button label="View collection" icon="owned" onPress={() => go("/profile/collection")} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  content: { paddingHorizontal: layout.screenMargin, paddingBottom: 20, gap: 14 },
  closeRow: { alignItems: "flex-end" },
  chip: { position: "absolute", left: 12, top: 12 },
  action: { paddingHorizontal: layout.screenMargin, paddingBottom: 8 },
  panel: { padding: 16, gap: 10, borderRadius: radius.card, backgroundColor: color.surfaceRaised },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  grow: { flex: 1 },
});
