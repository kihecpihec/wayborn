import { Slot, useSegments } from "expo-router";
import { useAuthSession } from "../../entry/AuthSession";
import { RoadStage } from "../../entry/Road";

const STOPS: Record<string, number> = { username: 1, specialization: 2, location: 3, area: 4, intro: 5 };

// Onboarding (AUTH-11, SPECIALIZATION-04). Available only to a signed-in player who has not finished it (root layout).
// One road stands behind every step (design/places onboarding), so the steps change in place instead of sliding over it.
export default function OnboardingLayout() {
  const { onboardingStep } = useAuthSession();
  const step = (useSegments() as string[])[1];
  // The first route only decides where to resume: the player already stands there.
  return <RoadStage stop={STOPS[step] ?? STOPS[onboardingStep ?? "username"] ?? 1}><Slot /></RoadStage>;
}
