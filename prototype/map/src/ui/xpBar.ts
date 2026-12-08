// Geometry for the XP bar. It does not compute levels or rewards: the caller passes
// the confirmed XP and the level bounds from the rules module (xp-rules-v1, D07).
// The estimate is drawn as its own segment after the confirmed fill and is never
// merged into it (DESIGN_GUIDELINES §4). No react-native imports.

export type XpBarInput = {
  /** XP at which the current level starts. */
  levelStartXp: number;
  /** XP at which the next level starts. */
  levelEndXp: number;
  /** Server-confirmed total XP. */
  confirmedXp: number;
  /** Provisional XP still waiting for the server; drawn separately. */
  estimatedXp?: number;
};

export type XpBarSegments = {
  /** Fraction of the track filled by confirmed XP, 0..1. */
  confirmed: number;
  /** Fraction of the track covered by the estimate, starting at `confirmed`, 0..1. */
  estimate: number;
};

export function xpBarSegments({
  levelStartXp,
  levelEndXp,
  confirmedXp,
  estimatedXp = 0,
}: XpBarInput): XpBarSegments {
  const span = levelEndXp - levelStartXp;
  if (!Number.isFinite(span) || span <= 0)
    throw new RangeError("levelEndXp must be greater than levelStartXp");
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const confirmed = clamp((confirmedXp - levelStartXp) / span);
  const estimate = Math.min(
    1 - confirmed,
    clamp(Math.max(0, estimatedXp) / span),
  );
  return { confirmed, estimate };
}
