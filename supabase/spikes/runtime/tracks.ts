// Synthetic walking tracks for the runtime spike. Pure TypeScript, no imports, so Deno and
// Node run identical input. Every sample passes the D05 accuracy limit.
export type SpikeFix = { latitude: number; longitude: number; accuracy: number; timestamp: number; segment: string };
export type Profile = "typical" | "turns" | "hz1" | "worst";

const START = { latitude: 46.05, longitude: 14.5, timestamp: 1796551200000 };
const M_PER_DEG = 111194.9;

// typical: an accepted fix every 3 s, 4 m apart (1.3 m/s).
// turns: as typical, but the heading alternates by 90 degrees every 5 samples, a staircase
//        that still travels forward (urban blocks).
// hz1: one fix per second at 1.4 m/s; most fixes are jitter-skipped by the 3 m rule.
// worst: the longest continuous step D05 allows, 59 m in 14.9 s (3.96 m/s), turning each step,
//        by swinging 20 degrees left and right, so every segment crosses several cells.
const SHAPE: Record<Profile, { step: number; intervalMs: number; turnEvery: number; turnDegrees: number }> = {
  typical: { step: 4, intervalMs: 3000, turnEvery: 0, turnDegrees: 0 },
  turns: { step: 4, intervalMs: 3000, turnEvery: 5, turnDegrees: 90 },
  hz1: { step: 1.4, intervalMs: 1000, turnEvery: 0, turnDegrees: 0 },
  worst: { step: 59, intervalMs: 14900, turnEvery: 1, turnDegrees: 20 },
};

export function makeTrack(profile: Profile, count: number): SpikeFix[] {
  const { step, intervalMs, turnEvery, turnDegrees } = SHAPE[profile];
  const cos = Math.cos((START.latitude * Math.PI) / 180);
  const baseHeading = 30;
  let north = 0;
  let east = 0;
  const track: SpikeFix[] = [];
  for (let i = 0; i < count; i++) {
    const heading = baseHeading + (turnEvery ? (Math.floor(i / turnEvery) % 2) * turnDegrees : 0);
    if (i > 0) {
      north += step * Math.cos((heading * Math.PI) / 180);
      east += step * Math.sin((heading * Math.PI) / 180);
    }
    track.push({
      latitude: START.latitude + north / M_PER_DEG,
      longitude: START.longitude + east / (M_PER_DEG * cos),
      accuracy: 5,
      timestamp: START.timestamp + i * intervalMs,
      segment: "s0",
    });
  }
  return track;
}
