import { Redirect } from "expo-router";
import React from "react";
import { useAuthSession } from "../../entry/AuthSession";

// Resumes onboarding at the first step this account has not finished.
export default function OnboardingStart() {
  const { onboardingStep } = useAuthSession();
  return <Redirect href={onboardingStep === "intro" ? "/onboarding/intro" : "/onboarding/location"} />;
}
