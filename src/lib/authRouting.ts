import type { OnboardingDraft } from "@/types/ride";

export function getOnboardingPath(draft: OnboardingDraft): string {
  if (!draft.role) return "/onboarding/role";
  if (draft.role === "driver") {
    if (!draft.vehicleType) return "/onboarding/vehicle-type";
    if (!draft.fullName || !draft.phone || !draft.licenseNumber)
      return "/onboarding/personal";
    return "/onboarding/vehicle";
  }
  return "/onboarding/personal";
}
