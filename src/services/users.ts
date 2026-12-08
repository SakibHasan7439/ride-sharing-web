"use client";

import type { OnboardingDraft, UserProfile, UserRole } from "@/types/ride";
import {
  clearOnboardingDraft,
  getOnboardingDraft,
  getUserProfile,
  setOnboardingDraft,
  setUserProfile,
  subscribeUserProfile,
  updateUserProfile,
} from "@/lib/firebase/users";
import { subscribeRtdbValue } from "@/services/rtdb";

export type { OnboardingDraft, UserProfile, UserRole };
export {
  clearOnboardingDraft,
  getOnboardingDraft,
  getUserProfile,
  setOnboardingDraft,
  setUserProfile,
  subscribeUserProfile,
  updateUserProfile,
};

export function saveOnboardingDraft(uid: string, draft: OnboardingDraft) {
  return setOnboardingDraft(uid, draft);
}

export function subscribeOnboardingDraft(
  uid: string,
  onData: (draft: OnboardingDraft | null) => void,
  onError: (message: string) => void,
) {
  return subscribeRtdbValue<OnboardingDraft>(
    `users/${uid}/onboardingDraft`,
    onData,
    onError,
  );
}
