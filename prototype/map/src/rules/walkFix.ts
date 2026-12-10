import type { Fix } from "../geo.ts";
import { MODE_RULES, validFix } from "./modeRules.ts";

/** The walking sample rule (D05). Running and cycling use `validFix` with their own rules (D20). */
export function validWalkFix(fix: Fix): boolean {
  return validFix(fix, MODE_RULES.walk);
}
