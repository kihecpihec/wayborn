// design/journeys 42 and K02: one row per specialization, with its travel icon.
import { SPECIALIZATIONS, specializationLabel, type Specialization } from "../activityMode";
import type { IconName } from "../ui/icons";

const TRAVEL_ICON: Record<Specialization, IconName> = { walker: "walker", runner: "run", cyclist: "cycle" };

export const TRAVEL_CHOICES = SPECIALIZATIONS.map((value) => ({ value, label: specializationLabel(value), icon: TRAVEL_ICON[value] }));
