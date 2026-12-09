// Messages from the native Map screen to the map document (WebView and iframe).
import type { Coordinate } from "./geo";
import type { DiscoveryOverlay } from "./discovery.ts";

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
  insets?: { top: number; bottom: number; attribution?: number };
  recenter: number;
  /** Render OSM features as Wayborn pixel art instead of raster tiles. */
  pixel: boolean;
  discovery?: DiscoveryOverlay;
  /** Reduce Motion: the camera jumps instead of gliding; no tile fade or zoom animation. */
  reduceMotion?: boolean;
};

export function locationMessage(props: MapProps) {
  const { point, path, segments = [], phase = "idle", weak = false, insets, recenter, pixel, reduceMotion = false } = props;
  return { type: "wayborn-location", point, path, segments, phase, weak, insets, recenter, pixel, reduceMotion };
}

