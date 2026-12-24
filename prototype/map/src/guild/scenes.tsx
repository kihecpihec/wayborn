// The guild's scenes (design/places guild): the hall, the street with a house for each guild, a guild's door, the map
// table and the banner workshop. Art: tools/buildGuildArt.py. One drawn pixel is 3 pt inside the hall and 4 pt outside.
import { useEffect, useMemo, useState } from "react";
import { Image, View, type ImageSourcePropType } from "react-native";
import { useIsFocused } from "expo-router";
import { normalizeAvatar } from "../avatar/appearance";
import { pngDataUri, type Rgb } from "../avatar/png";
import { BLINK, blinkUri, breathUri } from "../avatar/spriteUris";
import { largeSprite } from "../avatar/sprites";
import { Figure, at } from "../places/Camp";
import { pixelated } from "../places/Paper";
import { useSceneScale, type PlaceArt } from "../places/PlaceScreen";
import { zoneBlocks } from "../territory/overlay";
import { places, useReduceMotion } from "../ui";
import { useRecording } from "../WalkSession";
import { BEAT_MS, HALL_PLACES, WALK_BEATS, groundPixels, hallMembers, mapDrawn, restAt, walkIn } from "./hall";
import type { EmblemId, RosterEntry } from "./types";

const halls: Record<EmblemId, ImageSourcePropType> = {
  heron: require("../../assets/places/guild/hall-heron.png"),
  mossgate: require("../../assets/places/guild/hall-mossgate.png"),
  northgate: require("../../assets/places/guild/hall-northgate.png"),
  ember: require("../../assets/places/guild/hall-ember.png"),
  starfall: require("../../assets/places/guild/hall-starfall.png"),
  riverbend: require("../../assets/places/guild/hall-riverbend.png"),
};
const doors: Record<EmblemId, { closed: ImageSourcePropType; open: ImageSourcePropType }> = {
  heron: { closed: require("../../assets/places/guild/door-heron.png"), open: require("../../assets/places/guild/door-open-heron.png") },
  mossgate: { closed: require("../../assets/places/guild/door-mossgate.png"), open: require("../../assets/places/guild/door-open-mossgate.png") },
  northgate: { closed: require("../../assets/places/guild/door-northgate.png"), open: require("../../assets/places/guild/door-open-northgate.png") },
  ember: { closed: require("../../assets/places/guild/door-ember.png"), open: require("../../assets/places/guild/door-open-ember.png") },
  starfall: { closed: require("../../assets/places/guild/door-starfall.png"), open: require("../../assets/places/guild/door-open-starfall.png") },
  riverbend: { closed: require("../../assets/places/guild/door-riverbend.png"), open: require("../../assets/places/guild/door-open-riverbend.png") },
};
const workshops: Record<EmblemId, ImageSourcePropType> = {
  heron: require("../../assets/places/guild/workshop-heron.png"),
  mossgate: require("../../assets/places/guild/workshop-mossgate.png"),
  northgate: require("../../assets/places/guild/workshop-northgate.png"),
  ember: require("../../assets/places/guild/workshop-ember.png"),
  starfall: require("../../assets/places/guild/workshop-starfall.png"),
  riverbend: require("../../assets/places/guild/workshop-riverbend.png"),
};
const pieces = {
  hallDark: require("../../assets/places/guild/hall-dark.png"),
  shadow: require("../../assets/places/guild/shadow.png"),
  street: require("../../assets/places/guild/street.png"),
  streetNight: require("../../assets/places/guild/street-night.png"),
  streetFog: require("../../assets/places/guild/street-fog.png"),
  streetPlot: require("../../assets/places/guild/street-plot.png"),
  houses: require("../../assets/places/guild/houses.png"),
  housesNight: require("../../assets/places/guild/houses-night.png"),
  letter: require("../../assets/places/guild/letter.png"),
  table: require("../../assets/places/guild/table.png"),
  tableQuill: require("../../assets/places/guild/table-quill.png"),
} satisfies Record<string, ImageSourcePropType>;

/** The ground colour below every guild scene. */
export const guildGround = places.hall;
/** Where the words under each scene start, in the frame. */
export const UNDER = { hall: 492, street: 368, door: 344, table: 372, workshop: 280 } as const;

function Piece({ source, box, shown = true }: { source: ImageSourcePropType; box: readonly [number, number, number, number]; shown?: boolean }) {
  const scale = useSceneScale();
  return <Image source={source} resizeMode="stretch" accessibilityIgnoresInvertColors style={[at(scale, ...box), pixelated, !shown && { opacity: 0 }]} />;
}

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;

/** The guild's revealed ground, drawn on a map in the guild's colour. `shown` is how much of it is there, from the top. */
function Ground({ cells, emblem, box, grid, block, shown = 1 }: {
  cells: readonly string[]; emblem: EmblemId; box: readonly [number, number, number, number]; grid: readonly [number, number]; block: number; shown?: number;
}) {
  const scale = useSceneScale();
  const [columns, rows] = grid;
  const uri = useMemo(() => {
    const { fill, weave, edge } = places.guildCloth[emblem];
    return pngDataUri(groundPixels(zoneBlocks(cells, columns, rows), block), { f: rgb(fill), w: rgb(weave), e: rgb(edge) }, 9);
  }, [cells, columns, rows, block, emblem]);
  const [left, top, width, height] = box;
  return (
    <View style={[at(scale, left, top, width, height * shown), { overflow: "hidden" }]}>
      <Image source={{ uri }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[{ width: width * scale, height: height * scale }, pixelated]} />
    </View>
  );
}

/** What this phone has shown of each hall since the app opened: who stood there and which ground was on the wall. */
const known = new Map<string, { names: ReadonlySet<string>; ground: string }>();

type HallLife = { guildId: string; emblem: EmblemId; roster: readonly RosterEntry[]; cells: readonly string[] };

/** The guild's hall, with its members and its ground on the wall. Null: nobody can be reached, two cold candles. */
export function hallArt(life: HallLife | null): PlaceArt {
  const shape = { above: places.hallTop, width: 390, height: 492, anchor: 108, scrolls: true };
  if (!life) return { ...shape, source: pieces.hallDark };
  const members = hallMembers(life.roster);
  const ground = [...life.cells].sort().join();
  const names = members.map(({ name }) => name).join("\n");
  return { ...shape, source: halls[life.emblem], children: () => <Hall key={`${life.guildId}|${names}|${ground}`} {...life} members={members} ground={ground} /> };
}

function Hall({ guildId, emblem, cells, members, ground }: HallLife & { members: readonly RosterEntry[]; ground: string }) {
  const scale = useSceneScale();
  const moving = [useIsFocused(), !useReduceMotion(), !useRecording()].every(Boolean);
  const [before] = useState(() => known.get(guildId));
  const fresh = members.map(({ name }) => !!before && !before.names.has(name));
  const redraw = !!before && !!ground && before.ground !== ground;
  useEffect(() => {
    if (members.length) known.set(guildId, { names: new Set(members.map(({ name }) => name)), ground });
  }, [guildId, members, ground]);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setBeat((now) => now + 1), BEAT_MS);
    return () => clearInterval(timer);
  }, [moving]);
  return (
    <>
      {cells.length ? <Ground cells={cells} emblem={emblem} box={[123, 150, 144, 90]} grid={[24, 15]} block={2} shown={moving && redraw ? mapDrawn(beat) : 1} /> : null}
      {/* The back row first, so the front row stands before it. */}
      {members.map((member, place) => ({ member, place })).sort((a, b) => HALL_PLACES[a.place].feet - HALL_PLACES[b.place].feet).map(({ member, place }) => {
        const { x, feet } = HALL_PLACES[place];
        const walking = moving && fresh[place] && beat < WALK_BEATS;
        const aside = walking ? walkIn(place, beat) * 3 : 0;
        const rest = !moving ? "still" : walking ? (beat % 2 ? "breath" : "still") : restAt(place, beat);
        const look = normalizeAvatar(member.look ?? {});
        return (
          <View key={member.name} style={{ position: "absolute", left: aside * scale, top: 0, right: -aside * scale, bottom: 0 }}>
            <Piece source={pieces.shadow} box={[x - 31.5, feet - 9, 63, 15]} />
            <Figure look={look} x={x} feet={feet} px={3} drawWearer={({ left, top, cell }) => {
              const whole = { position: "absolute" as const, left, top, width: 21 * cell, height: 26 * cell };
              const eyes = { position: "absolute" as const, left: left + BLINK.x * cell, top: top + BLINK.y * cell, width: BLINK.width * cell, height: BLINK.height * cell };
              // Every pose stays mounted, so none loads late.
              return (
                <>
                  <Image source={largeSprite(look)} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, rest === "breath" && { opacity: 0 }]} />
                  {moving ? <Image source={{ uri: breathUri(look) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[whole, pixelated, rest !== "breath" && { opacity: 0 }]} /> : null}
                  {moving ? <Image source={{ uri: blinkUri(look) }} resizeMode="stretch" accessibilityIgnoresInvertColors style={[eyes, pixelated, rest !== "blink" && { opacity: 0 }]} /> : null}
                </>
              );
            }} />
          </View>
        );
      })}
    </>
  );
}

/** Where each house stands on the street, as tools/buildGuildArt.py cut them: 30 x 64 drawn pixels. */
const HOUSE = { width: 120, height: 256, top: 96, left: [-12, 88, 184, 284], order: ["heron", "mossgate", "northgate", "ember", "starfall", "riverbend"] as readonly EmblemId[] };

export type Street = "day" | "night" | "fog" | "plot";
/** The street of guild houses: one for each of the first four guilds in the list. */
export function streetArt(kind: Street, emblems: readonly EmblemId[] = []): PlaceArt {
  const night = kind === "night";
  const source = kind === "fog" ? pieces.streetFog : kind === "plot" ? pieces.streetPlot : night ? pieces.streetNight : pieces.street;
  return {
    source, above: night ? places.streetNightTop : places.streetTop, width: 392, height: 368, anchor: 100, scrolls: true,
    children: kind === "fog" || kind === "plot" ? undefined : () => <Houses emblems={emblems} night={night} />,
  };
}

function Houses({ emblems, night }: { emblems: readonly EmblemId[]; night: boolean }) {
  const scale = useSceneScale();
  return (
    <>
      {emblems.slice(0, HOUSE.left.length).map((emblem, slot) => (
        // The street is 1 pt wider than the frame on each side.
        <View key={slot} style={[at(scale, HOUSE.left[slot] - 1, HOUSE.top, HOUSE.width, HOUSE.height), { overflow: "hidden" }]}>
          <Image source={night ? pieces.housesNight : pieces.houses} resizeMode="stretch" accessibilityIgnoresInvertColors
            style={[at(scale, -HOUSE.order.indexOf(emblem) * HOUSE.width, -slot * HOUSE.height, HOUSE.width * HOUSE.order.length, HOUSE.height * HOUSE.left.length), pixelated]} />
        </View>
      ))}
    </>
  );
}

/** At one guild's door: open when anyone can join, closed by request, with your letter on it once you asked. */
export function doorArt(emblem: EmblemId, state: "open" | "closed" | "letter"): PlaceArt {
  return {
    source: doors[emblem].closed, above: places.streetTop, width: 392, height: 344, anchor: 100, scrolls: true,
    children: () => (state === "open" ? <OpenDoor emblem={emblem} /> : state === "letter" ? <Piece source={pieces.letter} box={[175, 240, 40, 32]} /> : null),
  };
}

/** The door opens as you arrive, after 300 ms. */
function OpenDoor({ emblem }: { emblem: EmblemId }) {
  const reduce = useReduceMotion();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return <Piece source={doors[emblem].open} box={[-1, 0, 392, 344]} shown={open || reduce} />;
}

/** The hall's map, taken down and read. Without ground to show, a quill waits beside the ink. */
export function tableArt(emblem: EmblemId, cells: readonly string[] | null): PlaceArt {
  return {
    source: cells && !cells.length ? pieces.tableQuill : pieces.table, above: places.tableTop, width: 390, height: 372, anchor: 100, scrolls: true,
    children: () => (cells?.length ? <Ground cells={cells} emblem={emblem} box={[48, 129, 288, 180]} grid={[48, 30]} block={2} /> : null),
  };
}

/** The banner with the chosen emblem on its frame. Every banner stays mounted, so a choice shows at once. */
export function workshopArt(emblem: EmblemId): PlaceArt {
  return {
    source: workshops[emblem], above: places.workshopTop, width: 392, height: 280, anchor: 100, scrolls: true,
    children: () => (Object.keys(workshops) as EmblemId[]).map((id) => <Piece key={id} source={workshops[id]} box={[-1, 0, 392, 280]} shown={id === emblem} />),
  };
}
