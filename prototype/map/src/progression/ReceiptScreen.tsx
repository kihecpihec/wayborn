// One receipt for everything newly granted (R03, R05, L02, L07). Skippable; closing it only marks it seen.
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTab } from "../navigation/useOpenTab";
import { SafeAreaView } from "react-native-safe-area-context";
import { putOn } from "../avatar/appearance";
import type { Avatar } from "../avatar/character";
import { itemIcon } from "../avatar/sprites";
import { useEconomy } from "../economy/EconomyProvider";
import { AllFireflies, Nightfall } from "../economy/Fireflies";
import { SLOT_LABELS, grouped } from "../economy/model";
import { CharacterShowcase } from "../showcase/CharacterShowcase";
import { SceneShowcase } from "../showcase/SceneShowcase";
import { BACKDROP_THUMBS, SYMBOL_ICONS } from "../showcase/sources.generated";
import { audio } from "../audio/audio";
import { AppText, Button, Capsule, FlatRow, HeaderIconButton, Icon, NavHeader, PlaceThemeProvider, ProgressTrack, TextAction, Tap, color, haptics, layout, placeThemes, type PlaceName } from "../ui";
import { knownPet, petUri, type PetId } from "../pets/art";
import { PetHero } from "../pets/PetArt";
import { PetFact } from "../pets/PetFact";
import { grantIcon } from "./LevelScreens";

import {
  EARNED_BY, buildReceipt, countLabel, dailyGoalsClosed, dayName, honorName, levelProgress, numberRanges, petReceipt, receiptCounts, receiptTitle, utcDay,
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
  const reached = receipt && !receipt.past && receipt.levels.length ? Math.max(...receipt.levels) : null;
  useEffect(() => {
    if (reached) audio.playOnce(`level ${reached}`, "level-up");
  }, [reached]);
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
  const put = (look: Avatar, id: string) => putOn(look, { slot: slot(id), itemId: id });
  const signaturesOnly = receipt.items.length > 0 && receipt.items.every((id) => signaturePath(id));
  // L02 one item from one level, R03 signature items, L07 several levels in one sync, R05 the first retroactive grant.
  const single = !receipt.past && receipt.levels.length <= 1 && receipt.items.length === 1 && !receipt.backdrops.length && !receipt.honors.length ? receipt.items[0] : null;
  const wearing = single ? [single] : !receipt.past && !receipt.levels.length && signaturesOnly ? receipt.items : null;
  const preview = wearing ? wearing.reduce(put, economy.look) : null;
  const climbed = !receipt.past && receipt.levels.length > 1;
  const icons = [...receipt.pets.filter(knownPet).map(() => ({ uri: petUri("mini", { scale: 12 }) })), ...receipt.items.map(itemIcon), ...receipt.honors.filter((g) => g.kind === "crest").map(grantIcon), ...receipt.backdrops.map((id) => BACKDROP_THUMBS[id])];
  const levelUp = single && receipt.levels.length === 1 && economy.progression ? levelProgress(economy.progression.xp, economy.progression.level) : null;
  const go = (path: string, params?: Record<string, string>) => {
    router.back();
    router.push(params ? { pathname: path as "/profile/customize", params } : (path as "/profile"));
  };
  /** A new piece is in the wardrobe (design/places/wardrobe); Collection holds achievements and honors. */
  const seeCollection = () => (receipt.items.length ? go("/profile/customize", { item: receipt.items[0] }) : go("/profile/collection"));
  const newPet = knownPet(petReceipt(receipt));
  if (newPet) return <NewPet pet={newPet} receipt={receipt} item={receipt.items[0] ? name(receipt.items[0]) : null} onClose={close} />;
  const petRows = receipt.pets.filter(knownPet).map((id) => ({
    id: `pet-${id}`, image: { uri: petUri("mini", { scale: 12 }) }, title: "Unicorn", detail: "New pet", onPress: () => go("/profile/pet"),
  }));
  const { paths } = receipt;
  const honorPaths = [...new Set(receipt.honors.flatMap((g) => PATHS.filter((path) => path === g.ref).map((path) => PATH_NAMES[path])))];

  // T08: an adventure from an earlier day was only now confirmed and moved a mastery path.
  if (receipt.late !== null && paths.length && economy.progression) {
    const { serverNow } = economy.progression;
    const day = dayName(receipt.late, utcDay(serverNow));
    const signature = receipt.items.find((id) => signaturePath(id));
    const piece = signature ? SIGNATURES[signaturePath(signature)!].name.split(" ").at(-1)!.toLowerCase() : null;
    const worn = receipt.items.reduce(put, economy.look);
    return (
      <ReceiptPage place="crossroads">
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <NavHeader title={paths.length === 1 ? PATH_NAMES[paths[0]] : "Mastery"} onBack={close} />
          </View>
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
            {petRows.map(({ id, ...row }) => <RewardRow key={id} {...row} />)}
            {receipt.items.map((id, i) => (
              <RewardRow key={id} divided={i > 0 || petRows.length > 0} image={itemIcon(id)} title={name(id)}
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
            <Button label="View collection" icon="owned" onPress={seeCollection} />
          )}
        </View>
      </ReceiptPage>
    );
  }

  // design/journeys G04 in the crossroads' colours (design/places goals): a path's 20-day step, worn in the scene it unlocks.
  if (!receipt.past && receipt.late === null && paths.length === 1 && !receipt.levels.length && receipt.items.length === 1
    && signaturePath(receipt.items[0]) === paths[0] && receipt.backdrops.length <= 1 && !receipt.patches.length && !receipt.pets.length) {
    const signature = receipt.items[0];
    const piece = SIGNATURES[paths[0]].name.split(" ").at(-1)!.toLowerCase();
    const scene = receipt.backdrops[0];
    const worn = put(economy.look, signature);
    return (
      <ReceiptPage place="crossroads">
        <ScrollView contentContainerStyle={styles.masteryContent}>
          <View style={styles.header}>
            <NavHeader title="Mastery unlocked" onBack={close}
              accessory={<HeaderIconButton icon="close" accessibilityLabel="Close" onPress={close} />} />
          </View>
          <View style={styles.masteryScene}>
            <SceneShowcase bleed look={worn} backdrop={scene ?? economy.backdrop} entrance={signature} />
            <Reveal />
          </View>
          <AppText variant="resultTitle" tone="textAccent" align="center" accessibilityRole="header" style={styles.masteryName}>
            {PATH_NAMES[paths[0]]}
          </AppText>
          <AppText variant="explanation" tone="textSuccess" align="center" style={styles.masteryDays}>
            {`${receipt.days} confirmed days`}
          </AppText>
          <View style={styles.masteryRows} testID="receipt-rewards">
            <FlatRow ruled small height={72} leading={<Image source={itemIcon(signature)} resizeMode="contain" style={styles.masteryArt} accessibilityIgnoresInvertColors />}
              title={name(signature)} detail={["Signature", "Unlocked"]} onPress={() => go(`/item/${signature}`)} />
            {scene ? (
              <FlatRow ruled small height={72} icon="image" iconSize={24} title={BACKDROP_NAMES[scene]}
                detail={["Backdrop", "Unlocked"]} onPress={() => go("/profile/customize", { section: "backdrops" })} />
            ) : null}
            {/* Earlier steps of the path granted in the same sync (not drawn). */}
            {receipt.honors.map((grant) => (
              <FlatRow key={grant.key} ruled small height={72} leading={<Image source={grantIcon(grant)} resizeMode="contain" style={styles.masteryArt} accessibilityIgnoresInvertColors />}
                title={honorName(grant.key)} detail={[grant.kind === "crest" ? "Crest" : "Honor", "Unlocked"]} />
            ))}
            {receipt.coins ? (
              <FlatRow ruled small height={72} leading={<Image source={COIN} resizeMode="contain" style={styles.masteryArt} accessibilityIgnoresInvertColors />}
                title={`${grouped(receipt.coins)} Coins`} detail="Already in your wallet" />
            ) : null}
          </View>
          <Button label={`Preview ${piece}`} icon="shirt" onPress={() => go(`/item/${signature}`)} style={styles.masteryPreview} />
          <View style={styles.masteryCollection}>
            <TextAction tone="textPrimary" label="View collection" onPress={seeCollection} />
          </View>
        </ScrollView>
      </ReceiptPage>
    );
  }

  // design/journeys 30: one new item from one level. The preview never equips.
  if (single && preview) {
    const coins = receipt.coins ? `+${grouped(receipt.coins)} coins` : null;
    return (
      <ReceiptPage place="camp">
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.levelClose}>
            <Tap press="control" accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={close}>
              <Icon name="close" size={21} color={color.textPrimary} />
            </Tap>
          </View>
          <AppText variant="largeTitle" tone="textAccent" align="center" accessibilityRole="header" style={styles.levelTitle}>
            {receiptTitle(receipt)}
          </AppText>
          <View style={styles.levelScene}>
            {single === "firefly_lantern" ? (
              // The thirtieth firefly: night falls and they all come out.
              <SceneShowcase bleed look={preview} backdrop={economy.backdrop} cell={6} behind={<Nightfall />}><AllFireflies /></SceneShowcase>
            ) : <SceneShowcase bleed look={preview} backdrop={economy.backdrop} cell={6} />}
            <Reveal />
          </View>
          <AppText variant="resultTitle" align="center" style={styles.itemName}>{name(single)}</AppText>
          <View style={styles.unlocked}>
            <AppText variant="explanation" tone="textSuccess" style={styles.unlockedLine}>{EARNED_BY[single] ?? `${SLOT_LABELS[slot(single)]} unlocked`}</AppText>
            {coins ? (
              <>
                <View style={styles.unlockedRule} />
                <AppText variant="explanation" tone="textSuccess" testID="receipt-coins" style={styles.unlockedLine}>{coins}</AppText>
              </>
            ) : null}
          </View>
          {levelUp && economy.progression ? (
            <>
              <View style={styles.levelTrack}>
                <ProgressTrack value={economy.progression.xp - levelUp.start} max={levelUp.end - levelUp.start} height={7}
                  label={`${grouped(levelUp.remaining)} XP to level ${levelUp.next}`} />
              </View>
              <AppText variant="explanation" tone="textSecondary" align="center" style={styles.toNext}>
                {`${grouped(levelUp.remaining)} XP to level ${levelUp.next}`}
              </AppText>
            </>
          ) : null}
          <Button label="Try it on" icon="shirt" onPress={() => go(`/item/${single}`)}
            style={levelUp ? styles.tryOn : styles.tryOnAlone} />
        </ScrollView>
      </ReceiptPage>
    );
  }

  const rows: (Omit<ComponentProps<typeof RewardRow>, "divided"> & { id: string })[] = receipt.past
    ? [
        ...petRows,
        ...(receipt.items.length ? [{ id: "items", image: itemIcon(receipt.items.at(-1)!), title: countLabel(receipt.items.length, "new item"),
          detail: receipt.items.length > 3 ? `${name(receipt.items[0])} through ${name(receipt.items.at(-1)!)}` : receipt.items.map(name).join(", "), onPress: () => go("/profile/past-rewards") }] : []),
        ...(receipt.backdrops.length ? [{ id: "backdrops", image: BACKDROP_THUMBS[receipt.backdrops[0]], title: countLabel(receipt.backdrops.length, "backdrop"),
          detail: receipt.backdrops.map((id) => BACKDROP_NAMES[id]).join(", "), onPress: () => go("/profile/customize", { section: "backdrops" }) }] : []),
        ...(receipt.honors.length ? [{ id: "honors", image: grantIcon(receipt.honors[0]), title: countLabel(receipt.honors.length, "honor"),
          detail: honorPaths.join(", ") || "Crest", onPress: () => go("/profile/past-rewards") }] : []),
      ]
    : [
        ...petRows,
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
    <ReceiptPage place="camp">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.closeRow}>
          <HeaderIconButton filled icon="close" accessibilityLabel="Close" onPress={close} />
        </View>
        <AppText variant={receipt.past ? "windowHeading" : "goalsTitle"} tone={receipt.past ? "textPrimary" : "textAccent"} align="center" accessibilityRole="header">
          {receiptTitle(receipt)}
        </AppText>
        {receipt.past && receipt.coins ? <AppText variant="totalReward" tone="textAccent" align="center" testID="receipt-coins">{`+${grouped(receipt.coins)} Coins`}</AppText> : null}
        {climbed ? <AppText variant="cardTitle" align="center">{`${receipt.levels.length} levels in one sync`}</AppText> : null}
        <View>
          {preview ? (
            <SceneShowcase bleed look={preview} backdrop={economy.backdrop}>
              <Capsule tone="accent" label="Preview" style={styles.chip} />
            </SceneShowcase>
          ) : (
            <ItemStage images={icons.length ? icons.slice(-3) : [receipt.patches.length ? SYMBOL_ICONS.expedition : grantIcon(receipt.honors[0])]} backdrop={economy.backdrop} height={170} label="New rewards" />
          )}
          <Reveal />
        </View>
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
      </ScrollView>
      <View style={styles.action}>
        {receipt.past ? (
          <Button label="Review rewards" icon="history" onPress={() => go("/profile/past-rewards")} />
        ) : (
          <Button label="View collection" icon="owned" onPress={seeCollection} />
        )}
      </View>
    </ReceiptPage>
  );
}

/** A receipt in the colours of the place its rewards belong to: the camp, the meadow or the crossroads. */
function ReceiptPage({ place, children }: { place: PlaceName; children: ReactNode }) {
  return (
    <PlaceThemeProvider place={place}>
      <SafeAreaView style={[styles.safe, { backgroundColor: placeThemes[place].background }]} testID="receipt-screen">{children}</SafeAreaView>
    </PlaceThemeProvider>
  );
}

/** design/pets 01: the level 5 reward, or the beta gift, leads with the unicorn. Nothing is equipped until the player asks for it. */
function NewPet({ pet, receipt, item, onClose }: { pet: PetId; receipt: Receipt; item: string | null; onClose: () => void }) {
  const openTab = useOpenTab();
  const economy = useEconomy();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const trip = economy.pets?.trip;
  const entry = economy.pets?.pets.find(({ id }) => id === pet);
  const from = entry?.gift ? "A gift for beta players" : `Level ${entry?.unlockLevel ?? 5} reward`;
  const bring = async () => {
    setSaving(true);
    setError(false);
    const result = await economy.savePet(pet);
    setSaving(false);
    if (result?.status !== "ok") {
      haptics.failure();
      setError(true);
      return;
    }
    haptics.confirmed();
    // The unicorn is now on the Map, beside the player.
    openTab("/");
  };
  return (
    <ReceiptPage place="meadow">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.levelClose}>
          <Tap press="control" accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
            <Icon name="close" size={21} color={color.textPrimary} />
          </Tap>
        </View>
        <AppText variant="playerName" tone="textAccent" align="center" accessibilityRole="header" style={styles.petTitle}>New pet!</AppText>
        <AppText variant="explanation" tone="textSecondary" align="center" style={styles.petReward} testID="receipt-coins">
          {`${from}${receipt.coins ? `  |  +${grouped(receipt.coins)} coins` : ""}`}
        </AppText>
        <View style={styles.petScene}>
          <PetHero backdrop={economy.backdrop} />
          <Reveal />
        </View>
        <AppText variant="title" align="center" style={styles.petName}>Unicorn</AppText>
        <View style={styles.petFacts} testID="receipt-rewards">
          {trip ? (
            <>
              <PetFact icon="reach" label="Captures around you" value={`${trip.reachM} m reach`} />
              <PetFact icon="sparkles" label={`${Math.round(trip.lastsMs / 60_000)} min trips`} value={`${trip.limit} every day`} last={!item} />
            </>
          ) : null}
          {item ? <PetFact icon="backpack" label={item} value="Also unlocked" quiet last /> : null}
        </View>
      </ScrollView>
      <View style={styles.petActions}>
        {error ? <AppText variant="explanation" tone="textDanger" align="center" accessibilityLiveRegion="polite">Couldn’t save. Check your connection and try again.</AppText> : null}
        <Button label="Bring your unicorn" loading={saving} onPress={() => void bring()} />
        <View style={styles.petLater}>
          <TextAction label="Not now" tone="textPrimary" onPress={onClose} />
        </View>
      </View>
    </ReceiptPage>
  );
}

const styles = StyleSheet.create({
  // design/pets 01: "New pet!" 74 to 124, "Level 5 reward" 122 to 146, the scene at 156, "Unicorn" 422 to 466,
  // the facts from 492, "Bring your unicorn" at 682 and "Not now" at 748.
  petTitle: { marginTop: -28, lineHeight: 50 },
  petReward: { marginTop: -16, lineHeight: 24 },
  petScene: { marginTop: -4 },
  petName: { marginTop: 8, lineHeight: 44 },
  petFacts: { marginTop: 11 },
  petActions: { paddingHorizontal: layout.screenMargin, paddingBottom: 18, gap: 12 },
  petLater: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  safe: { flex: 1 },
  content: { paddingHorizontal: layout.screenMargin, paddingBottom: 20, gap: 14 },
  closeRow: { alignItems: "flex-end", paddingTop: 8 },
  chip: { position: "absolute", left: 20, top: 16 },
  // design/journeys G04: the scene at 120, the path's name at 407, its days at 457, 72 pt rows from 511, the preview
  // at 704 and "View collection" at 765.
  // The header brings its own margins.
  header: { marginHorizontal: -layout.screenMargin },
  masteryContent: { paddingHorizontal: layout.screenMargin, paddingBottom: 20 },
  masteryScene: { marginTop: 19 },
  masteryName: { marginTop: 43, lineHeight: 45 },
  masteryDays: { marginTop: 5, lineHeight: 33 },
  masteryRows: { marginTop: 21 },
  masteryArt: { width: 44, height: 44, imageRendering: "pixelated" } as object,
  masteryPreview: { marginTop: 49 },
  masteryCollection: { marginTop: 7, minHeight: 44, alignItems: "center", justifyContent: "center" },
  // design/journeys 30, under the content's 14 pt gap: × at 66, title at 93, scene at 172, name at 447,
  // "Outfit unlocked | +5 coins" at 499, track at 571, "XP to level" at 591, Try it on at 738.
  levelClose: { alignItems: "flex-end", paddingTop: 14, marginRight: 4 },
  levelTitle: { lineHeight: 56, marginTop: -8, marginHorizontal: -4 },
  levelScene: { marginTop: 9 },
  itemName: { lineHeight: 45, marginTop: 17 },
  unlocked: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", marginTop: -7 },
  unlockedLine: { lineHeight: 37 },
  unlockedRule: { width: 1, height: 15, marginHorizontal: 10, backgroundColor: color.success, opacity: 0.52 },
  levelTrack: { marginTop: 21, marginHorizontal: 2 },
  toNext: { lineHeight: 33, marginTop: -1 },
  tryOn: { marginTop: 100 },
  tryOnAlone: { marginTop: 40 },
  action: { paddingHorizontal: layout.screenMargin, paddingBottom: 18 },
});
