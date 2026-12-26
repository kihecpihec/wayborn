// Messages from the native Map screen to the map document (WebView and iframe).
import { avatarKey, normalizeAvatar, type Look } from "../avatar/appearance.ts";
import type { Character } from "../avatar/character.ts";
import { mapSheet, miniUri } from "../avatar/spriteUris.ts";
import type { Coordinate } from "../geo";
import { TROT, petUri, type PetId } from "../pets/art.ts";
import { REST_ART, restBeats } from "../pets/idle.ts";
import type { DiscoveryOverlay } from "../discovery.ts";
import type { GroundColour } from "../territory/flags.ts";
import type { TerritoryOverlay } from "../territory/overlay.ts";

export type MapProps = {
  point: Coordinate | null;
  /** The current trail segment. */
  path: Coordinate[];
  /** Earlier segments of this adventure; never joined to each other (gaps are not bridged). */
  segments?: Coordinate[][];
  /** Lifecycle phase: "paused" brings the evening and the tent. */
  phase?: string;
  /** Weak or lost GPS: dashed uncertainty ring around the last accepted position (M2-12). */
  weak?: boolean;
  /** Space taken by native chrome, so the player stays visible between the HUD and controls. */
  insets?: { top: number; bottom: number };
  recenter: number;
  /** Frame this box once per `nonce` (Show on map). Built only from revealed cells. */
  focus?: { north: number; south: number; east: number; west: number; nonce: number } | null;
  /** The avatar's equipped cosmetics; the default look when absent. */
  look?: Look & Partial<Character>;
  /** The equipped pet, standing beside the avatar unless it is on a trip. */
  pet?: PetId | null;
  /** The unicorn's trip and its sheet (design/pets T01 to T10), or null while it is with the player and the sheet is closed. */
  petTrip?: PetMarks | null;
  /** Render OSM features as Wayborn pixel art instead of raster tiles. */
  pixel: boolean;
  discovery?: DiscoveryOverlay;
  /** Current territory inside the revealed map, with owner tags. */
  territory?: TerritoryOverlay;
  /** Captured ground that the server hasn't confirmed yet. */
  capture?: CaptureMarks | null;
  /** Where the track can still close a loop. */
  loopStart?: Coordinate | null;
  /** The player's own color, for ground their unicorn just brought home. */
  colour?: GroundColour;
  onTerritoryPress?: (owner: { name: string; mine: boolean }) => void;
  /** The basemap's state: the Map says "Map unavailable" in its own sheet (design/journeys M05). */
  onTilesChange?: (state: TilesState) => void;
  /** Loads the basemap again each time this number changes (the sheet's "Try again"). */
  retryTiles?: number;
  /** Reduce Motion: the camera jumps instead of gliding; no tile fade or zoom animation. */
  reduceMotion?: boolean;
};

export type TilesState = "loading" | "ready" | "unavailable";

/** The basemap state the map document reports. Anything else is ignored. */
export function tilesState(data: unknown): TilesState | null {
  try {
    const value = typeof data === "string" ? JSON.parse(data) : data;
    const state = value?.type === "wayborn-tiles" ? value.state : null;
    return state === "loading" || state === "ready" || state === "unavailable" ? state : null;
  } catch {
    return null;
  }
}

/** What the map shows of the unicorn's trips. A preview: the server decides what is captured. */
export type PetMarks = {
  /** Its sheet is open: the map moves close to `center` and shows everything below. Otherwise only `trail` is drawn. */
  open: boolean;
  /** The position the trip would start from, or the middle of its ground. The map keeps it in view. */
  center: Coordinate | null;
  /** The reach: solid with its label, dashed while the position is still being read, or not drawn. */
  reach: "solid" | "dashed" | null;
  reachM: number;
  /** Outlines of the places in the question. Everything else is dimmed. */
  targets: [number, number][][];
  /** Outlines of the places it is away for. Everything else is dimmed. */
  away: [number, number][][];
  /** Outlines of the places it brought home that the territory layer doesn't show yet. */
  captured: [number, number][][];
  /** The burst around the ground after a trip. */
  sparks: boolean;
  /** The trail around its ground, on this phone's clock. The unicorn is there and not beside the player. */
  trail: PetTrail | null;
};
export type PetTrail = {
  id: string;
  rings: [number, number][][];
  sentAt: number;
  dueAt: number;
  /** The trip is over. `whole`: it got every place it was sent for, so the rainbow closes. */
  closed: boolean;
  whole: boolean;
  open: boolean;
  /** Moves on the spot. Never during an adventure. */
  lively: boolean;
};

type Ring = [number, number][];
/** Ground captured by this adventure and by others that wait for the server (design/places map 36 to 38). */
export type CaptureMarks = {
  colour: GroundColour;
  /** Outlines: polygons of rings, the first of each the outer edge. */
  shapes: Ring[][];
  cells: Ring[];
  /** The loop that just closed: its cells fill one after another from where it closed. `id` makes sure it happens once. */
  fresh: { id: number; cells: Ring[]; from: [number, number] } | null;
  /** The small flag stands in the middle of the last loop. */
  flag: { uri: string; at: [number, number] } | null;
};

/** A message from the map document. Anything else is ignored. */
export function territoryPress(data: unknown): { name: string; mine: boolean } | null {
  try {
    const value = typeof data === "string" ? JSON.parse(data) : data;
    return value?.type === "wayborn-territory" && typeof value.name === "string"
      ? { name: value.name, mine: value.mine === true }
      : null;
  } catch {
    return null;
  }
}

export function locationMessage(props: MapProps) {
  const { point, path, segments = [], phase = "idle", weak = false, insets, recenter, pixel, reduceMotion = false, focus = null } = props;
  // The document cannot load bundled assets, so only the chosen look's sprite travels with the message.
  const avatar = normalizeAvatar(props.look);
  const look = avatarKey(avatar);
  return { type: "wayborn-location", point, path, segments, phase, weak, insets, recenter, focus, pixel, reduceMotion, look, sprite: miniUri(avatar),
    // Wings, a cape or a cloud: every frame in one picture. Like the unicorn, they hold still during an adventure.
    moves: mapSheet(avatar, reduceMotion || phase !== "idle"),
    pet: props.pet ? petUri("mini") : "", trot: props.pet ? TROT.map((art) => petUri(art)) : [],
    // It blinks and swishes its tail while nothing records.
    rest: props.pet && phase === "idle" && !reduceMotion ? { art: REST_ART.map((art) => petUri(art)), beats: restBeats } : null };
}

