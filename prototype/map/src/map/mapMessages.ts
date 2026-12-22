// Messages from the native Map screen to the map document (WebView and iframe).
import { avatarKey, normalizeAvatar, type Look } from "../avatar/appearance.ts";
import type { Character } from "../avatar/character.ts";
import { miniUri } from "../avatar/spriteUris.ts";
import type { Coordinate } from "../geo";
import { TROT, petUri, type PetId } from "../pets/art.ts";
import type { DiscoveryOverlay } from "../discovery.ts";
import type { TerritoryOverlay } from "../territory/overlay.ts";

export type MapProps = {
  point: Coordinate | null;
  /** The current trail segment. */
  path: Coordinate[];
  /** Earlier segments of this adventure; never joined to each other (gaps are not bridged). */
  segments?: Coordinate[][];
  /** Lifecycle phase: paused and interrupted show the held avatar and the pause marker. */
  phase?: string;
  /** Weak or lost GPS: dashed uncertainty ring around the last accepted position (M2-12). */
  weak?: boolean;
  /** Space taken by native chrome, so the player stays visible between the HUD and controls. */
  /** `compact`: the idle Map's one-line credit under Play (Frontier review 08), instead of the bar. */
  insets?: { top: number; bottom: number; attribution?: number; compact?: boolean };
  recenter: number;
  /** Frame this box once per `nonce` (Show on map). Built only from revealed cells. */
  focus?: { north: number; south: number; east: number; west: number; nonce: number } | null;
  /** The avatar's equipped cosmetics; the default look when absent. */
  look?: Look & Partial<Character>;
  /** The equipped pet, standing beside the avatar and never anywhere else. */
  pet?: PetId | null;
  /** The capture sheet's part of the map (design/pets 07 to 19), or null while the sheet is closed. */
  petCapture?: PetMarks | null;
  /** Render OSM features as Wayborn pixel art instead of raster tiles. */
  pixel: boolean;
  discovery?: DiscoveryOverlay;
  /** Current territory inside the revealed map, with owner tags. */
  territory?: TerritoryOverlay;
  /** The adventure's pending capture: closed loops and the start of a path that can still close. */
  capture?: CaptureMarks;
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

/** What the map shows while the capture sheet is open. A preview: the server decides what is captured. */
export type PetMarks = {
  /** The position the capture would use; the map keeps it in view. */
  center: Coordinate | null;
  /** The 20 m circle: solid with its label, dashed while the position is still being read, or not drawn. */
  reach: "solid" | "dashed" | null;
  reachM: number;
  /** Outlines of the places in the question; everything else is dimmed. */
  targets: [number, number][][];
  /** Outlines of the places just captured that the territory layer doesn't show yet. */
  captured: [number, number][][];
  /** The burst around the player after a capture. */
  sparks: boolean;
  /** One lap of the pet around the captured ground; never during an adventure, and never with Reduce Motion. */
  lap: { id: string; rings: [number, number][][] } | null;
};

export type CaptureMarks = { loops: Coordinate[][]; start: Coordinate | null };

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
  return { type: "wayborn-location", point, path, segments, phase, weak, insets, recenter, focus, pixel, reduceMotion, look, sprite: miniUri(avatar), pet: props.pet ? petUri("mini") : "", trot: props.pet ? TROT.map((art) => petUri(art)) : [] };
}

