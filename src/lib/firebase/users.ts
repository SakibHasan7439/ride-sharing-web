"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import type {
  NearbyRider,
  OnboardingDraft,
  PublicUserProfile,
  UserProfile,
} from "@/types/ride";
import { stripUndefined } from "@/lib/firebase/sanitize";
import {
  get,
  onValue,
  ref,
  remove,
  set,
  update,
  type Unsubscribe,
} from "firebase/database";

function userRef(uid: string) {
  return ref(getRealtimeDatabase(), `users/${uid}`);
}

/** Nested under users so existing users/$uid write rules apply (no separate /drafts path). */
function draftRef(uid: string) {
  return ref(getRealtimeDatabase(), `users/${uid}/onboardingDraft`);
}

type StoredUserNode = UserProfile & {
  onboardingDraft?: OnboardingDraft;
};

function parseUserProfile(value: unknown): UserProfile | null {
  if (!value || typeof value !== "object") return null;
  const node = value as StoredUserNode;
  if (!node.onboardingComplete || !node.uid || !node.role) return null;
  const { onboardingDraft: _draft, ...profile } = node;
  return profile as UserProfile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await get(userRef(uid));
  if (!snap.exists()) return null;
  return parseUserProfile(snap.val());
}

export async function setUserProfile(profile: UserProfile): Promise<void> {
  // Full replace — clears any nested onboardingDraft.
  await set(userRef(profile.uid), stripUndefined(profile));
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<UserProfile>,
): Promise<void> {
  // RTDB rejects `undefined` inside update(); `null` removes the field instead
  // (e.g. clearing an optional bio).
  const values = Object.fromEntries(
    Object.entries(patch).map(([key, value]) => [
      key,
      value === undefined ? null : value,
    ]),
  );
  await update(userRef(uid), values);
}

export function subscribeUserProfile(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
): Unsubscribe {
  return onValue(userRef(uid), (snap) => {
    onChange(snap.exists() ? parseUserProfile(snap.val()) : null);
  });
}

export async function getOnboardingDraft(
  uid: string,
): Promise<OnboardingDraft> {
  try {
    const snap = await get(draftRef(uid));
    if (!snap.exists()) return {};
    return (snap.val() as OnboardingDraft) ?? {};
  } catch {
    return {};
  }
}

export async function setOnboardingDraft(
  uid: string,
  draft: OnboardingDraft,
): Promise<void> {
  try {
    await set(draftRef(uid), stripUndefined(draft));
  } catch (error) {
    // Don't crash signup if RTDB rules lag — local draft in SessionProvider still works.
    console.warn("[firebase] setOnboardingDraft failed", error);
  }
}

export async function clearOnboardingDraft(uid: string): Promise<void> {
  try {
    await remove(draftRef(uid));
  } catch (error) {
    console.warn("[firebase] clearOnboardingDraft failed", error);
  }
}

export function subscribeAllUsers(
  onChange: (users: UserProfile[]) => void,
): Unsubscribe {
  return onValue(ref(getRealtimeDatabase(), "users"), (snap) => {
    if (!snap.exists()) {
      onChange([]);
      return;
    }
    const value = snap.val() as Record<string, StoredUserNode>;
    onChange(
      Object.values(value)
        .map(parseUserProfile)
        .filter((profile): profile is UserProfile => profile != null),
    );
  });
}

export function profileToNearbyRider(profile: UserProfile): NearbyRider | null {
  if (
    profile.role !== "driver" ||
    !profile.vehicleType ||
    !profile.vehicle ||
    !profile.onboardingComplete
  ) {
    return null;
  }

  return {
    id: profile.uid,
    fullName: profile.fullName,
    rating: profile.rating,
    trips: profile.trips ?? 0,
    vehicleType: profile.vehicleType,
    vehicle: profile.vehicle,
    etaMinutes: profile.etaMinutes,
    fare: profile.fare,
    currency: profile.currency,
    distanceKm: profile.distanceKm,
  };
}

export function profileToPublicProfile(
  profile: UserProfile,
): PublicUserProfile {
  return {
    id: profile.uid,
    role: profile.role,
    fullName: profile.fullName,
    rating: profile.rating,
    trips: profile.trips ?? 0,
    phone: profile.phone,
    bio: profile.bio,
    memberSince: profile.memberSince,
    vehicleType: profile.vehicleType,
    vehicle: profile.vehicle,
    etaMinutes: profile.etaMinutes,
    fare: profile.fare,
    currency: profile.currency,
    distanceKm: profile.distanceKm,
  };
}

export function findPublicProfile(
  users: UserProfile[],
  id: string,
): PublicUserProfile | null {
  const match = users.find((user) => user.uid === id);
  return match ? profileToPublicProfile(match) : null;
}

export function findPublicProfileByName(
  users: UserProfile[],
  name: string,
  role?: UserProfile["role"],
): PublicUserProfile | null {
  const normalized = name.trim().toLowerCase();
  const match = users.find(
    (user) =>
      user.fullName.toLowerCase() === normalized &&
      (role ? user.role === role : true),
  );
  return match ? profileToPublicProfile(match) : null;
}
