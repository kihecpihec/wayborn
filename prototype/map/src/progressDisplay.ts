// How discovery and progress read on screen (PROGRESS rules, D17 decisions 4 and 15, D07).
// Display only: the server owns confirmed XP, levels and cell counts. Pure; no react-native.
import { getHexagonAreaAvg, UNITS } from "h3-js";

/** 1 place = 1 H3 resolution-11 cell (D02). Area shown for places uses the average cell area. */
export const PLACE_RESOLUTION = 11;
const PLACE_AREA_M2 = getHexagonAreaAvg(PLACE_RESOLUTION, UNITS.m2);

/** Estimated discovery XP per new place before the server confirms (xp-rules-v1 trial, D07). */
export const ESTIMATED_XP_PER_PLACE = 10;

function grouped(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** "8,600 m²" below 10,000 m², otherwise "1.3 ha"; rounded to the nearest 100 m² first (decision 15). */
export function formatArea(squareMetres: number): string {
  const rounded = Math.round(Math.max(0, squareMetres) / 100) * 100;
  return rounded < 10_000 ? `${grouped(rounded)} m²` : `${(rounded / 10_000).toFixed(1)} ha`;
}

export function placesArea(places: number): number {
  return Math.max(0, places) * PLACE_AREA_M2;
}

/** Completion headline: "1.3 ha newly discovered", or "No new ground this time". */
export function discoveryHeadline(places: number): string {
  return places > 0 ? `${formatArea(placesArea(places))} newly discovered` : "No new ground this time";
}

export function formatPlaces(places: number): string {
  return `${grouped(places)} ${places === 1 ? "place" : "places"}`;
}

export function formatXp(xp: number): string {
  return `${grouped(xp)} XP`;
}

/**
 * Level bounds of the xp-rules-v1 trial schedule (D07): level n starts at 50 × n × (n − 1)
 * cumulative XP. The level itself comes from the server's progress page.
 */
export function levelBounds(level: number): { start: number; end: number } {
  const n = Math.max(1, Math.floor(level));
  return { start: 50 * n * (n - 1), end: 50 * (n + 1) * n };
}

/** Distance in summaries and totals: "2.1 km", "12 km"; under a kilometre keeps two decimals ("0.35 km"). */
export function summaryDistance(metres: number): string {
  const km = Math.max(0, metres) / 1000;
  if (km < 1) return `${km.toFixed(2)} km`;
  const [whole, part] = km.toFixed(1).split(".");
  return `${grouped(Number(whole))}${part === "0" ? "" : `.${part}`} km`;
}

/** Active time in summaries: "24 min", "1 h 05 min". The live HUD keeps minutes and seconds. */
export function summaryDuration(milliseconds: number): string {
  const minutes = Math.floor(Math.max(0, milliseconds) / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

/** Distance in kilometres with two decimals ("2.31 km"), as on the HUD and cards. */
export { formatDistance, formatActiveTime } from "./navigation/adventureBannerModel";
