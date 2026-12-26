// Customize (design/places/wardrobe): the player's own tent on top, what they have on as the buttons of the categories, and
// everything of one category in rows below. What isn't theirs yet stands after what is: it can be tried on, bought right here
// with a coin, or it says how it is earned. A choice only previews; Profile and the Map change after the server saves. The gold
// tick keeps every change, the arrow takes them back.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BARE_HEAD, DEFAULT_LOOK, isOnePiece, putOn, wears, withChanges } from "../avatar/appearance";
import { CHARACTER_OPTIONS, FACES, HAIRS, OPTION_NAMES, PIECES, swatch, type Avatar, type Character } from "../avatar/character";
import { MiniCharacter } from "../avatar/Character";
import { EYES } from "../avatar/person";
import { FACE_TILE, bodyTileUri, faceTileUri, hairUri } from "../avatar/spriteUris";
import { audio } from "../audio/audio";
import type { SoundId } from "../audio/catalog";
import { useStackLink } from "../navigation/useStackLink";
import { ShelfLabel, campArt, campGround } from "../places/Camp";
import { PaperNote, PaperToast } from "../places/PaperNote";
import { PlaceNavHeader, PlaceScreen, standing, useSceneScale } from "../places/PlaceScreen";
import { MIRROR_START, mirrorCloseArt, wardrobeArt } from "../places/Tent";
import { knownPet, type PetId } from "../pets/art";
import { PetImage } from "../pets/PetArt";
import { BACKDROPS, BACKDROP_NAMES, unlockLabel, type BackdropId } from "../progression/rules";
import { knownBackdrop } from "../showcase/CharacterShowcase";
import { FLAGS, FLAG_NAMES, type FlagId } from "../territory/flags";
import { Appear, AppText, HeaderIconButton, MapSymbol, PixelBox, PixelButton, Tap, flags, haptics, places } from "../ui";
import { VIEWS, ownsBackdrop } from "./backdrops";
import { useEconomy } from "./EconomyProvider";
import { Flag, FlagOnMap } from "./FlagSection";
import { sameAvatar } from "./model";
import { OfflineNotice } from "./OfflineNotice";
import { buyTrouble, coins, type Trouble } from "./stall";
import type { CatalogItem, CosmeticSlot } from "./types";
import {
  GROUPS, backdropWay, coveredNote, groupOf, hung, isSlot, noteOf, pieceName, shelves, wayDone, wayOf, type Group, type Known, type Tab, type Thing,
} from "./wardrobe";
import { Colours, GroupButton, Piece, Row, RowsHead, Secret, SlotButton, Tile, WayTag, useTileWidth, view } from "./WardrobeTiles";

/** What each part of a person is made of, for the mark on its button. */
const PARTS: Partial<Record<Tab, readonly (keyof Character)[]>> = {
  body: ["base", "skin"], hair: ["hair", "hairColour"], face: ["face", "eyes", "facialHair", "detail"],
};
const FACE_NAMES: Record<string, string> = { none: "No beard", beard: "Beard", blush: "Blush" };
const FACE_DETAILS = ["freckles", "blush", "glasses"] as const satisfies readonly (typeof CHARACTER_OPTIONS.detail)[number][];
const rgb = ([r, g, b]: readonly number[]) => `rgb(${r}, ${g}, ${b})`;
const SECTIONS: Record<string, Tab> = { backdrops: "backdrop", pet: "pet", flag: "flag" };

/** The same link can be followed again: every time is a new one. */
const nonce = () => String(Date.now());

/** A thing that isn't the player's and is on them only here. */
type Tried = { id: string; trouble: Trouble | null; busy: boolean };

/** The frame's y: the status bar ends at 52, and the scene stands 56 higher than it was drawn. The categories start at 358. */
const STATUS = 52;
const LIFT = 56;
const SLOTS_AT = 358;
/** A short phone shows a little less of the tent, so the rows below keep some room. */
const useCrop = () => Math.round(Math.max(0, Math.min(44, (740 - useWindowDimensions().height) * 0.6)));

export function CustomizeScreen() {
  const router = useRouter();
  const link = useStackLink();
  const economy = useEconomy();
  const scale = useSceneScale();
  const crop = useCrop();
  const saved = economy.look;
  const { state, progression } = economy;
  const params = useLocalSearchParams<{ section?: string; backdrop?: string; item?: string; at?: string }>();
  const online = economy.status === "ready";

  const [tab, setTab] = useState<Tab>(SECTIONS[params.section ?? ""] ?? "outfit");
  /** Unsaved choices only, so a refreshed saved look is never overwritten by an old preview. */
  const [changes, setChanges] = useState<Partial<Avatar>>({});
  const [scene, setScene] = useState<BackdropId | null>(null);
  /** undefined shows the saved one, null is "No pet". */
  const [petChoice, setPetChoice] = useState<PetId | null | undefined>(undefined);
  const [flagChoice, setFlagChoice] = useState<FlagId | null>(null);
  const [tried, setTried] = useState<Tried | null>(null);
  /** A backdrop that isn't the player's yet: never part of a save. */
  const [triedScene, setTriedScene] = useState<BackdropId | null>(null);
  /** Bought on this visit; also theirs while the next read is still under way. */
  const [bought, setBought] = useState<readonly string[]>([]);
  /** The last one of them, until something else is chosen: the rows show where it is now. */
  const [fresh, setFresh] = useState<string | null>(null);
  /** The shirt that came off for a dress: picking pants puts it back on. */
  const [shirt, setShirt] = useState<string | null>(null);
  const [behind, setBehind] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timer);
  }, [toast]);
  // The tent opens with a sound of its own, and every new choice answers the tap (AUDIO).
  useEffect(() => audio.play("tent-opens"), []);

  const owned = useMemo(() => new Set([...economy.owned, ...bought]), [economy.owned, bought]);
  const known: Known = useMemo(() => ({
    catalog: state?.catalog ?? [], owned, achievements: economy.achievements?.achievements ?? [],
    progress: progression ? { xp: progression.xp, level: progression.level, days: progression.days } : null,
  }), [state, owned, economy.achievements, progression]);

  // A link may open on something: a reward's backdrop, or a piece that is tried on or already the player's.
  const asked = params.item ?? params.backdrop;
  const request = asked ? `${asked}:${params.at ?? ""}` : null;
  const [answered, setAnswered] = useState<string | null>(null);
  if (request && request !== answered && state && (params.item || progression)) {
    setAnswered(request);
    const item = known.catalog.find((entry) => entry.id === params.item);
    const backdrop = BACKDROPS.find((id) => id === params.backdrop);
    if (item) {
      setTab(item.slot);
      setBehind(item.slot === "pack");
      setTriedScene(null);
      const way = wayOf(item, known);
      if (way.kind === "owned") {
        setTried(null);
        setChanges((now) => ({ ...now, ...clothesOf(putOn(withChanges(saved, now), { slot: item.slot, itemId: item.id })) }));
      } else setTried({ id: item.id, trouble: null, busy: false });
    } else if (backdrop) {
      setTab("backdrop");
      if (ownsBackdrop(progression, backdrop)) setScene(backdrop);
      else setTriedScene(backdrop);
    }
  }

  const look = withChanges(saved, changes);
  const triedItem = known.catalog.find((entry) => entry.id === tried?.id) ?? null;
  const triedWay = triedItem ? wayOf(triedItem, known) : triedScene ? backdropWay(triedScene, false) : null;
  /** The shirt a dress took off, or the one everybody starts with. */
  const backOn = [shirt, saved.outfit].find((id) => id && !isOnePiece(id)) ?? DEFAULT_LOOK.outfit;
  const shown = triedItem && triedWay?.kind !== "secret" ? putOn(look, { slot: triedItem.slot, itemId: triedItem.id }, backOn) : look;
  const savedScene = knownBackdrop(economy.backdrop);
  const chosenScene = scene ?? savedScene;
  const shownScene = triedScene ?? chosenScene;
  const unicorn = economy.pets?.pets.find((entry) => entry.id === "unicorn") ?? null;
  const petName = unicorn?.givenName ?? "Unicorn";
  const shownPet = petChoice === undefined ? economy.pet : petChoice;
  const savedFlag = economy.flag ?? "green";
  const shownFlag = flagChoice ?? savedFlag;

  const sceneChanged = chosenScene !== savedScene;
  const petChanged = shownPet !== economy.pet;
  const flagChanged = shownFlag !== savedFlag;
  const lookChanged = !sameAvatar(look, saved) || sceneChanged;
  const changed = lookChanged || petChanged || flagChanged;
  const trying = !!tried || !!triedScene;
  const buying = !!tried?.busy;
  const tabChanged = (id: Tab) => isSlot(id) ? look[id] !== saved[id] : id === "backdrop" ? sceneChanged : id === "pet" ? petChanged : id === "flag" ? flagChanged
    : PARTS[id]!.some((key) => look[key] !== saved[key]);

  // A server from before the separate pieces has no pants or shoes, one without progression no backdrops.
  const offered = (id: Tab) => id === "pants" || id === "shoes" ? known.catalog.some((item) => item.slot === id)
    : id === "backdrop" ? !!progression : id === "pet" ? !!unicorn : id === "flag" ? economy.hasFlags : true;
  const tabsOf = (group: Group) => GROUPS[group].tabs.filter(({ id }) => offered(id));
  const groups = (Object.keys(GROUPS) as Group[]).filter((group) => tabsOf(group).length);
  const group = groupOf(tab);

  const touched = () => {
    setFresh(null);
    setError(null);
    setToast(null);
  };
  const dropTrial = () => {
    setTried(null);
    setTriedScene(null);
  };
  const open = (next: Tab) => {
    if (buying) return;
    setFresh(null);
    dropTrial();
    setTab(next);
    setBehind(next === "pack");
  };
  const choose = <K extends keyof Character>(key: K, value: Avatar[K]) => {
    if (look[key] !== value) audio.play(CHOICE_SOUNDS[key]);
    touched();
    setChanges((now) => ({ ...now, [key]: value }));
  };
  /** On the player themselves. Here a shirt is only a shirt; trying or buying one puts on the whole outfit. */
  const wear = (item: CatalogItem, whole = false) => {
    const next = item.slot === "outfit" && !whole ? { ...look, outfit: item.id } : putOn(look, { slot: item.slot, itemId: item.id }, backOn);
    if (next.outfit !== look.outfit && !isOnePiece(look.outfit)) setShirt(look.outfit);
    touched();
    setChanges((now) => ({ ...now, ...clothesOf(next) }));
  };
  const pick = ({ item, way }: Thing) => {
    if (way.kind === "owned") {
      if (tried || !wears(look, { slot: item.slot, itemId: item.id })) audio.play(WEAR_SOUNDS[item.slot]);
      setTried(null);
      return wear(item);
    }
    touched();
    if (tried?.id === item.id) return setTried(null);
    if (way.kind !== "secret") audio.play(WEAR_SOUNDS[item.slot]);
    setTried({ id: item.id, trouble: null, busy: false });
  };
  const undo = () => {
    touched();
    if (trying) return dropTrial();
    setChanges({});
    setShirt(null);
    setScene(null);
    setPetChoice(undefined);
    setFlagChoice(null);
  };
  const failed = (words: string) => {
    haptics.failure();
    audio.play("not-now");
    setError(words);
  };
  const save = async () => {
    setSaving(true);
    touched();
    const { head, outfit, pants, shoes, pack, base, skin, hair, hairColour, eyes, facialHair, detail, face } = look;
    const result = !lookChanged ? { status: "ok" as const } : sceneChanged
      ? await economy.saveAppearance({ head, outfit, pants, shoes, pack, base, skin, hair, hairColour, eyes, facialHair, detail, face, backdrop: chosenScene })
      : await economy.equip(look);
    // The pet is its own save. If only that fails, the look above is already saved and the pet stays a preview.
    const petResult = result?.status === "ok" && petChanged ? await economy.savePet(shownPet) : null;
    // So is the flag.
    const flagResult = result?.status === "ok" && flagChanged ? await economy.saveFlag(shownFlag) : null;
    setSaving(false);
    if (result?.status !== "ok")
      return failed(!result ? SAVE_OFFLINE : `${result.status === "invalid_character" ? "That appearance isn’t available." : "That item isn’t in your collection."} Your saved look hasn’t changed.`);
    setChanges({});
    setScene(null);
    if (petChanged && petResult?.status !== "ok") return failed(petResult?.status === "conflict" ? PET_CONFLICT : PET_OFFLINE);
    setPetChoice(undefined);
    if (flagChanged && flagResult?.status !== "ok") return failed(FLAG_OFFLINE);
    haptics.confirmed();
    audio.play("wear-it");
    setFlagChoice(null);
    setToast("Saved");
  };
  const note = trying && triedWay ? noteOf(triedItem, triedWay, known, { balance: economy.balance ?? 0, online, trouble: tried?.trouble ?? null }) : null;
  const buy = async () => {
    if (!triedItem || !note?.buy || buying) return;
    const { sells, price } = note.buy;
    setTried({ id: triedItem.id, trouble: tried?.trouble ?? null, busy: true });
    const trouble = buyTrouble(await economy.purchase(sells, price));
    if (trouble) {
      haptics.failure();
      audio.play("not-now");
      return setTried({ id: triedItem.id, trouble, busy: false });
    }
    haptics.confirmed();
    audio.play("buy");
    setBought((now) => [...now, sells, ...Object.values(PIECES.own[sells] ?? {})]);
    wear(triedItem, true);
    setFresh(triedItem.id);
    setTried(null);
    setToast("It’s yours. The tick keeps it on.");
  };
  const shop = (more: { slot: CosmeticSlot } | { item: string }) => link("shop", { pathname: "/profile/shop", params: { ...more, at: nonce() } }, true);
  const seeWay = () => {
    if (triedWay?.kind === "goal") link("collection", { pathname: "/profile/collection", params: { achievement: triedWay.achievement.id, at: nonce() } }, true);
    else if (triedWay?.kind === "level") router.push("/profile/level-rewards");
    else if (triedWay?.kind === "path") router.push(`/goals/mastery/${triedWay.path}`);
  };

  const inCamp = tab === "backdrop" || tab === "pet";
  const inMirror = tab === "hair" || tab === "face";
  const status = STATUS + LIFT + crop;
  const hanging = hung(shown, known.catalog, owned, state?.inventory ?? []);
  const art = inCamp ? standing(campArt({ look: shown, backdrop: shownScene, shelf: economy.shelf, pet: shownPet }), status)
    : inMirror ? standing(mirrorCloseArt(shown), status + MIRROR_START)
    : standing(wardrobeArt({ look: shown, behind, hanging, flag: tab === "flag" ? <Flag colour={flags[shownFlag]} size={7 * scale} /> : null }), status);

  const back = () => (router.canGoBack() ? router.back() : router.replace("/profile"));
  // Brings what is being tried on above the note that covers the lower rows.
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(0);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const triedTile = useRef<ComponentRef<typeof View>>(null);
  const bring = useCallback((covered: number) => {
    const [tile, header, rows] = [triedTile.current, frame.current, list.current];
    if (!tile || !header || !rows) return;
    // The rows end at the tab bar on some systems and run under it on others, so their own lower edge counts.
    rows.measureInWindow((_rx, from, _rw, room) => header.measureInWindow((_x, top, _w, tall) => tile.measureInWindow((_tx, y, _tw, h) => {
      // The note reaches 11 pt higher than its measured height while no adventure banner stands on it (PlaceScreen).
      const [first, last] = [top + tall + 5, from + room - covered - 16];
      const by = y < first ? y - first : Math.max(0, Math.min(y - first, y + h - last));
      if (by) rows.scrollTo({ y: Math.max(0, scrolled.current + by), animated: true });
    })));
  }, []);

  if (!state)
    return (
      <PlaceScreen testID="customize-screen" place="camp" headerPlace="campHeader" ground={campGround} art={{ ...art, status: undefined, anchor: 100, scrolls: true }}
        header={<PlaceNavHeader title="Customize" onBack={back} />}>
        {(bottom) => <View style={{ paddingHorizontal: 20, paddingTop: 322 * scale, paddingBottom: bottom.inset + bottom.banner + 16 }}><OfflineNotice /></View>}
      </PlaceScreen>
    );

  const worn = (id: CosmeticSlot) => known.catalog.find((item) => item.id === shown[id]);
  const slotArt = (id: Tab) => {
    if (id === "pants" && isOnePiece(shown.outfit) || id === "pet" && !shownPet) return <AppText variant="noteExtra" tone="textSecondary" chrome>None</AppText>;
    if (isSlot(id)) return <Piece item={{ id: shown[id], slot: id }} look={shown} room={46} />;
    if (id === "body") return <MiniCharacter look={{ ...shown, head: BARE_HEAD }} width={39} />;
    if (id === "hair") return <Picture uri={hairUri(shown, 4)} width={52.5} height={42.5} foot />;
    if (id === "face") return <Picture uri={faceTileUri(shown)} width={58} height={49} />;
    if (id === "backdrop") return view(VIEWS[shownScene], 82, 48);
    return id === "pet" ? <PetImage art="face" cell={1.2} /> : <Flag colour={flags[shownFlag]} size={3} />;
  };
  const secret = triedWay?.kind === "secret";
  const name = secret ? "???" : tab === "pants" && isOnePiece(shown.outfit) ? "No pants" : isSlot(tab) ? pieceName(worn(tab) ?? { id: "", slot: tab, name: "" })
    : tab === "body" ? OPTION_NAMES.base[look.base] : tab === "hair" ? OPTION_NAMES.hair[look.hair] : tab === "face" ? OPTION_NAMES.face[look.face]
    : tab === "backdrop" ? BACKDROP_NAMES[shownScene] : tab === "pet" ? (shownPet ? petName : "No pet") : FLAG_NAMES[shownFlag];
  const stands = secret ? { words: "Not found yet", tone: "textSecondary" as const } : trying ? { words: "Trying it on", tone: "textAccent" as const }
    : tabChanged(tab) ? { words: "Not saved yet", tone: "textAccent" as const }
    : { words: tab === "backdrop" ? "Your camp" : isSlot(tab) ? "Wearing it" : "Yours", tone: "textSuccess" as const };

  const header = (
    <View ref={frame} collapsable={false}>
      <View style={{ height: (SLOTS_AT - STATUS - crop) * scale }}>
        {inCamp ? <ShelfLabel shelf={economy.shelf} headerEnd={status} /> : null}
        <View style={styles.top}>
          {/* Right behind it may be a backdrop’s white moon, or on a short phone the rack. */}
          <HeaderIconButton icon="back" size={26} filled={inCamp || crop > 0} accessibilityLabel="Back" onPress={back} />
          <View style={styles.groups} accessibilityRole="tablist" accessibilityLabel="Customize section">
            {groups.map((id) => (
              <GroupButton key={id} label={GROUPS[id].label} chosen={id === group} marked={tabsOf(id).some((entry) => tabChanged(entry.id))}
                onPress={() => id !== group && open(tabsOf(id)[0].id)} />
            ))}
          </View>
        </View>
        {inCamp || inMirror ? null : (
          <MapSymbol testID="turn-around" symbol="turn" label="Turn around" onPress={() => setBehind((now) => !now)} style={[styles.symbol, { right: 16, top: (112 - STATUS) * scale }]} />
        )}
        {(changed || trying) && !saving ? (
          <MapSymbol testID="undo-changes" symbol="undo" label={trying ? "Take it off" : "Undo"} disabled={buying} onPress={undo} style={[styles.symbol, { right: 12, top: (206 - STATUS - crop) * scale }]} />
        ) : null}
        {changed && !trying ? (
          <MapSymbol testID="save-appearance" symbol="check" label="Save" loading={saving} onPress={() => void save()} style={[styles.symbol, { right: 8, top: (284 - STATUS - crop) * scale }]} />
        ) : null}
        {toast ? <View style={styles.toast} pointerEvents="none"><PaperToast testID="stage-chip" words={toast} /></View> : null}
      </View>
      <View style={styles.slots} accessibilityRole="tablist" accessibilityLabel={GROUPS[group].label}>
        {tabsOf(group).map(({ id, label }) => (
          <SlotButton key={id} label={label} chosen={id === tab} marked={tabChanged(id)} onPress={() => id !== tab && open(id)}>{slotArt(id)}</SlotButton>
        ))}
      </View>
      <View style={styles.name} testID="shown-name" accessible accessibilityLiveRegion="polite" accessibilityLabel={secret ? stands.words : `${name}, ${stands.words}`}>
        <AppText variant="gearTitle" numberOfLines={1} style={styles.shrink}>{name}</AppText>
        <AppText variant="noteValue" tone={stands.tone}>{stands.words}</AppText>
      </View>
    </View>
  );

  const footer = note ? (
    <PaperNote testID="trying-note" ground={campGround} title={note.title} line={note.line} done={note.done} alert={note.alert}>
      {note.buy ? (
        <>
          <PixelButton testID="buy-item" kind="buy" art="coin" word="Buy" label={`Buy for ${coins(note.buy.price)}`} disabled={!note.buy.enabled} loading={buying} onPress={() => void buy()} style={styles.buy} />
          <PixelButton testID="see-in-shop" kind="shop" art="shop" word="Shop" label="See it in the Shop" disabled={buying} onPress={() => shop({ item: note.buy!.sells })} style={styles.visit} />
        </>
      ) : note.opens ? <MapSymbol testID="see-way" symbol={note.opens.symbol} label={note.opens.label} onPress={seeWay} /> : null}
    </PaperNote>
  ) : error ? (
    <PaperNote testID="save-failed" ground={campGround} title="Appearance not saved" line={error} alert>
      <MapSymbol symbol="retry" label="Try again" loading={saving} onPress={() => void save()} />
    </PaperNote>
  ) : null;

  return (
    <PlaceScreen testID="customize-screen" place="camp" headerPlace="camp" ground={campGround} art={art} header={header} contentKey={tab} footer={footer}
      scroller={list} onScrolled={(y) => { scrolled.current = y; }}>
      {(bottom) => (
        <View style={[styles.list, { paddingBottom: bottom.inset + bottom.banner + 24 }]}>
          <KeepInView on={tried?.id ?? triedScene ?? (fresh && `now yours: ${fresh}`)} covered={bottom.inset + bottom.banner} bring={bring} />
          <Appear key={tab}>
            {isSlot(tab) ? (
              <Things slot={tab} look={look} shown={shown} saved={saved} known={known} tried={tried} fresh={fresh} tile={triedTile} onPick={pick} onShop={() => shop({ slot: tab })} />
            ) : tab === "body" ? <Body look={look} saved={saved} changes={changes} onChoose={choose} />
              : tab === "hair" ? <Hair look={look} saved={saved} onChoose={choose} />
              : tab === "face" ? <Face look={look} saved={saved} faces={!!progression} onChoose={choose} />
              : tab === "backdrop" ? (
                <Scenes shown={shownScene} saved={savedScene} known={known} owns={(id) => ownsBackdrop(progression, id)} tile={triedTile} onPick={(id, mine) => {
                  if (id !== shownScene) audio.play("new-backdrop");
                  touched();
                  setTriedScene(mine || triedScene === id ? null : id);
                  if (mine) setScene(id);
                }} />
              ) : tab === "pet" && unicorn ? (
                <Pets unicorn={unicorn} name={petName} shown={shownPet} saved={economy.pet} onOpen={() => router.push("/profile/pet")} onPick={(pet) => {
                  if (pet && pet !== shownPet) audio.play("pet-joins");
                  touched();
                  setPetChoice(pet);
                }} />
              ) : (
                <Banners shown={shownFlag} saved={savedFlag} onPick={(id) => {
                  if (id !== shownFlag) audio.play("new-color");
                  touched();
                  setFlagChoice(id);
                }} />
              )}
          </Appear>
        </View>
      )}
    </PlaceScreen>
  );
}

const clothesOf = ({ head, outfit, pants, shoes, pack }: Avatar) => ({ head, outfit, pants, shoes, pack });

/** After the note has taken its room, what it is about stands above it. */
function KeepInView({ on, covered, bring }: { on: string | null; covered: number; bring: (covered: number) => void }) {
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => bring(covered), 60);
    return () => clearTimeout(timer);
  }, [on, covered, bring]);
  return null;
}

/** Everything of one kind: the player's own first, then what isn't theirs yet with the way to the Shop. */
function Things({ slot, look, shown, saved, known, tried, fresh, tile, onPick, onShop }: {
  slot: CosmeticSlot; look: Avatar; shown: Avatar; saved: Avatar; known: Known; tried: Tried | null; fresh: string | null; tile: RefObject<ComponentRef<typeof View> | null>;
  onPick: (thing: Thing) => void; onShop: () => void;
}) {
  const width = useTileWidth(4);
  const { mine, others } = shelves(slot, known);
  const covered = coveredNote(shown.outfit, slot);
  return (
    <>
      {covered ? (
        <View testID="covered" accessible accessibilityLiveRegion="polite" accessibilityLabel={covered.join(" ")} style={styles.covered}>
          <AppText variant="sheetRowStrong">{covered[0]}</AppText>
          <AppText variant="sheetRow" tone="textSecondary">{covered[1]}</AppText>
        </View>
      ) : null}
      <Row>
        {mine.map((thing) => {
          const { item } = thing;
          const equipped = wears(saved, { slot, itemId: item.id });
          const chosen = wears(shown, { slot, itemId: item.id });
          const source = item.source === "founder" ? "Founder reward" : item.source === "season" ? "Season reward" : null;
          return (
            <Tile key={item.id} innerRef={item.id === fresh ? tile : undefined} testID={`slot-${item.id}`} width={width} chosen={chosen} saved={equipped} disabled={tried?.busy}
              label={[pieceName(item), source, chosen && !equipped ? "Preview" : equipped ? "Equipped" : "Owned"].filter(Boolean).join(", ")} onPress={() => onPick(thing)}>
              <Piece item={item} look={look} />
            </Tile>
          );
        })}
      </Row>
      {others.length ? (
        <RowsHead title="Not yours yet" count={others.length}>
          {others.some(({ way }) => way.kind === "shop") ? (
            <PixelButton testID="open-shop-rows" kind="shop" art="shop" word="Shop" label="Open the Shop" height={40} disabled={tried?.busy} onPress={onShop} style={styles.shop} />
          ) : null}
        </RowsHead>
      ) : null}
      <Row>
        {others.map((thing, i) => {
          const { item, way } = thing;
          const hidden = way.kind === "secret";
          const chosen = tried?.id === item.id;
          return (
            // A secret keeps its name to itself, also where only a computer reads it.
            <Tile key={item.id} innerRef={chosen ? tile : undefined} testID={hidden ? `secret-${i + 1}` : `slot-${item.id}`} width={width} height={92} chosen={chosen} disabled={tried?.busy} secret={hidden}
              faded={!hidden && way.kind !== "shop"} tag={hidden ? undefined : <WayTag way={way} done={wayDone(way, known.progress)} />}
              label={hidden ? "Not found yet" : `${pieceName(item)}, ${way.kind === "shop" ? `${coins(way.price)}` : `Locked, ${noteOf(item, way, known, NOWHERE)?.title}`}${chosen ? ", Preview" : ""}`}
              hint={hidden ? "Tells you a little about it" : "Tries it on"} onPress={() => onPick(thing)}>
              {hidden ? <Secret id={item.id} /> : <Piece item={item} look={look} />}
            </Tile>
          );
        })}
      </Row>
    </>
  );
}
const NOWHERE = { balance: 0, online: true, trouble: null } as const;

type Choose = <K extends keyof Character>(key: K, value: Avatar[K]) => void;
const Picture = ({ uri, width, height, foot = false }: { uri: string; width: number; height: number; foot?: boolean }) => view({ uri }, width, height, foot);

/** The player in one of the two bodies, and the colors of their skin. */
function Body({ look, saved, changes, onChoose }: { look: Avatar; saved: Avatar; changes: Partial<Avatar>; onChoose: Choose }) {
  const width = useTileWidth(2);
  return (
    <>
      <Row>
        {CHARACTER_OPTIONS.base.map((id) => (
          <Tile key={id} testID={`base-${id}`} width={width} height={110} label={OPTION_NAMES.base[id]} chosen={look.base === id} saved={saved.base === id} onPress={() => onChoose("base", id)}>
            <Picture uri={bodyTileUri(withChanges(saved, { ...changes, base: id }))} width={84} height={96} foot />
          </Tile>
        ))}
      </Row>
      <RowsHead title="Skin" />
      <Colours testPrefix="skin" chosen={look.skin} onChoose={(id) => onChoose("skin", id as Avatar["skin"])}
        options={CHARACTER_OPTIONS.skin.map((id) => ({ id, colour: rgb(swatch("skin", id)), label: `Skin tone, ${OPTION_NAMES.skin[id]}` }))} />
    </>
  );
}

function Hair({ look, saved, onChoose }: { look: Avatar; saved: Avatar; onChoose: Choose }) {
  const width = useTileWidth(4);
  return (
    <>
      <View style={styles.colours}>
        <Colours testPrefix="haircolour" chosen={look.hairColour} onChoose={(id) => onChoose("hairColour", id as Avatar["hairColour"])}
          options={CHARACTER_OPTIONS.hairColour.map((id) => ({ id, colour: rgb(swatch("hairColour", id)), label: OPTION_NAMES.hairColour[id] }))} />
      </View>
      <Row>
        {HAIRS.map((id) => (
          <Tile key={id} testID={`hair-${id}`} width={width} label={OPTION_NAMES.hair[id]} chosen={look.hair === id} saved={saved.hair === id} onPress={() => onChoose("hair", id)}>
            <Picture uri={hairUri({ ...look, hair: id }, 4)} width={75.6} height={61.2} foot />
          </Tile>
        ))}
      </Row>
    </>
  );
}

/** Their own face on every tile. `faces`: a server from before the faces can't save one. */
function Face({ look, saved, faces, onChoose }: { look: Avatar; saved: Avatar; faces: boolean; onChoose: Choose }) {
  const width = useTileWidth(4);
  const tile = (key: "face" | "facialHair" | "detail", id: string, testPrefix: string) => {
    const chosen = look[key] === id;
    return (
      <Tile key={`${key}-${id}`} testID={`${testPrefix}-${id}`} width={width} height={66} label={FACE_NAMES[id] ?? (OPTION_NAMES[key] as Record<string, string>)[id]} chosen={chosen} saved={saved[key] === id}
        // Freckles, blush and glasses come off with a second tap.
        onPress={() => onChoose(key, (key === "detail" && chosen ? "none" : id) as never)}>
        <Picture uri={faceTileUri({ ...look, [key]: id })} width={FACE_TILE.width * 6} height={FACE_TILE.height * 6} foot />
      </Tile>
    );
  };
  return (
    <>
      {faces ? <Row>{FACES.map((id) => tile("face", id, "face"))}</Row> : null}
      <RowsHead title="Eyes" />
      <Colours testPrefix="eyes" chosen={look.eyes} onChoose={(id) => onChoose("eyes", id as Avatar["eyes"])}
        options={CHARACTER_OPTIONS.eyes.map((id) => ({ id, colour: rgb(EYES[id]), label: OPTION_NAMES.eyes[id] }))} />
      <RowsHead title="Beard and details" />
      <Row>
        {CHARACTER_OPTIONS.facialHair.map((id) => tile("facialHair", id, "facial"))}
        {FACE_DETAILS.map((id) => tile("detail", id, "detail"))}
      </Row>
    </>
  );
}

function Scenes({ shown, saved, known, owns, tile, onPick }: {
  shown: BackdropId; saved: BackdropId; known: Known; owns: (id: BackdropId) => boolean; tile: RefObject<ComponentRef<typeof View> | null>; onPick: (id: BackdropId, mine: boolean) => void;
}) {
  const width = useTileWidth(2);
  // The player's own first, as in every other category.
  const mine = BACKDROPS.filter(owns);
  return (
    <Row>
      {[...mine, ...BACKDROPS.filter((id) => !owns(id))].map((id) => {
        const has = owns(id);
        const way = backdropWay(id, has);
        const chosen = id === shown;
        return (
          <Tile key={id} testID={`backdrop-${id}`} innerRef={chosen ? tile : undefined} width={width} height={84} chosen={chosen} saved={id === saved} faded={!has} over
            label={`${BACKDROP_NAMES[id]}, ${id === saved ? "equipped" : has ? "owned" : `locked, ${unlockLabel(id)}`}`} tag={has ? undefined : <WayTag way={way} done={wayDone(way, known.progress)} />}
            onPress={() => onPick(id, has)}>
            {view(VIEWS[id], "100%", 100)}
          </Tile>
        );
      })}
    </Row>
  );
}

function Pets({ unicorn, name, shown, saved, onPick, onOpen }: {
  unicorn: { owned: boolean; unlockLevel: number; id: string }; name: string; shown: PetId | null; saved: PetId | null; onPick: (pet: PetId | null) => void; onOpen: () => void;
}) {
  const width = useTileWidth(2);
  return (
    <>
      <Row>
        <Tile testID="pet-none" width={width} height={110} label={`No pet${saved === null ? ", Equipped" : shown === null ? ", Preview" : ""}`} chosen={shown === null} saved={saved === null} onPress={() => onPick(null)}>
          <AppText variant="stubTitle" tone="textSecondary" chrome>No pet</AppText>
        </Tile>
        <Tile testID="pet-unicorn" width={width} height={110} chosen={shown === "unicorn"} saved={saved === "unicorn"} faded={!unicorn.owned}
          tag={unicorn.owned ? undefined : <WayTag way={{ kind: "level", level: unicorn.unlockLevel }} done={null} />}
          label={unicorn.owned ? `${name}, ${saved === "unicorn" ? "Equipped" : shown === "unicorn" ? "Preview" : "Owned"}` : `Unicorn, locked until level ${unicorn.unlockLevel}`}
          onPress={() => (unicorn.owned ? onPick(knownPet(unicorn.id)) : onOpen())}>
          <PetImage art="big" cell={3.5} off={unicorn.owned ? false : "navy"} />
        </Tile>
      </Row>
      <Tap testID="open-pet" press="control" accessibilityRole="button" accessibilityLabel={`What does ${name === "Unicorn" ? "your unicorn" : name} do?`} style={styles.ask}
        onPress={() => {
          haptics.selection();
          onOpen();
        }}>
        <PetImage art="face" cell={1.2} />
        <PixelBox kind="paper" outline={places.boxes.outline} style={styles.question}>
          <AppText variant="noteTitle" tone="textInk" chrome numberOfLines={1}>{`What does ${name === "Unicorn" ? "your unicorn" : name} do?`}</AppText>
        </PixelBox>
      </Tap>
    </>
  );
}

function Banners({ shown, saved, onPick }: { shown: FlagId; saved: FlagId; onPick: (id: FlagId) => void }) {
  const width = useTileWidth(3);
  return (
    <>
      <Row>
        {FLAGS.map((id) => (
          <Tile key={id} testID={`flag-${id}`} width={width} chosen={id === shown} saved={id === saved} label={`${FLAG_NAMES[id]}${id === saved ? ", Your flag" : id === shown ? ", Preview" : ""}`} onPress={() => onPick(id)}>
            <Flag colour={flags[id]} size={4.5} />
          </Tile>
        ))}
      </Row>
      <FlagOnMap shown={shown} />
    </>
  );
}

/** What another one of each sounds like. */
const WEAR_SOUNDS: Record<CosmeticSlot, SoundId> = { head: "wear-hat", outfit: "wear-outfit", pants: "wear-outfit", shoes: "wear-outfit", pack: "wear-pack" };
const CHOICE_SOUNDS: Record<keyof Character, SoundId> = {
  base: "new-body", hair: "new-hair", facialHair: "new-hair",
  skin: "new-color", hairColour: "new-color", eyes: "new-color", face: "new-color", detail: "new-color",
};
const FLAG_OFFLINE = "Your flag hasn’t changed. Reconnect and try again.";
const PET_OFFLINE = "Your unicorn’s place hasn’t changed. Reconnect and try again.";
const PET_CONFLICT = "Your pet was changed on another phone. Try again to use this choice.";
const SAVE_OFFLINE = "Your saved look hasn’t changed. Reconnect and try again.";

// design/places/wardrobe, frame y: the groups 58 to 98, the categories 358 to 436, the name 446 to 474, the rows from 484.
const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 2, paddingTop: 4, paddingLeft: 6, paddingRight: 14 },
  groups: { flex: 1, flexDirection: "row", gap: 6 },
  symbol: { position: "absolute" },
  toast: { position: "absolute", left: 0, right: 0, top: 52 },
  slots: { flexDirection: "row", justifyContent: "center", gap: 9, paddingHorizontal: 14 },
  name: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10, minHeight: 28, marginTop: 10, marginBottom: 2, paddingHorizontal: 20 },
  shrink: { flexShrink: 1 },
  list: { paddingHorizontal: 20, paddingTop: 8 },
  covered: { gap: 2, marginBottom: 12 },
  colours: { marginTop: 4, marginBottom: 12 },
  shop: { minWidth: 92, marginVertical: -8 },
  buy: { width: 88 },
  visit: { width: 98 },
  ask: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  question: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, paddingBottom: 2 },
});
