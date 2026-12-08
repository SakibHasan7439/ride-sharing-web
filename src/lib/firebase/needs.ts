"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import { stripUndefined } from "@/lib/firebase/sanitize";
import type { Place } from "@/types/geo";
import type { ClockTime, FindARide, Weekday } from "@/types/ride";
import {
  get,
  onValue,
  ref,
  remove,
  set,
  type Unsubscribe,
} from "firebase/database";

function needRef(passengerId: string) {
  return ref(getRealtimeDatabase(), `needs/${passengerId}`);
}

export function subscribeFindARide(
  passengerId: string,
  onChange: (need: FindARide | null) => void,
): Unsubscribe {
  return onValue(needRef(passengerId), (snap) => {
    onChange(snap.exists() ? (snap.val() as FindARide) : null);
  });
}

export async function getFindARide(
  passengerId: string,
): Promise<FindARide | null> {
  const snap = await get(needRef(passengerId));
  return snap.exists() ? (snap.val() as FindARide) : null;
}

export async function upsertFindARide(input: {
  passengerId: string;
  from: Place;
  to: Place;
  leaveAround: ClockTime;
  weekdays: Weekday[];
}): Promise<FindARide> {
  const need: FindARide = {
    passengerId: input.passengerId,
    from: input.from,
    to: input.to,
    leaveAround: input.leaveAround,
    weekdays: input.weekdays,
    updatedAt: Date.now(),
  };
  await set(needRef(input.passengerId), stripUndefined(need));
  return need;
}

export async function clearFindARide(passengerId: string): Promise<void> {
  await remove(needRef(passengerId));
}
