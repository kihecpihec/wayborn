import type { Fix } from "../geo.ts";

export function validWalkFix(fix: Fix): boolean {
  return (
    Number.isFinite(fix.timestamp) &&
    fix.timestamp >= 0 &&
    Number.isFinite(fix.latitude) &&
    Math.abs(fix.latitude) <= 90 &&
    Number.isFinite(fix.longitude) &&
    Math.abs(fix.longitude) <= 180 &&
    fix.accuracy !== null &&
    Number.isFinite(fix.accuracy) &&
    fix.accuracy >= 0 &&
    fix.accuracy <= 50
  );
}
