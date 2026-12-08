"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import { newRequestId } from "@/lib/firebase/ids";
import { stripUndefined } from "@/lib/firebase/sanitize";
import type { Place } from "@/types/geo";
import type { RideRequest, UserProfile } from "@/types/ride";
import {
  get,
  onValue,
  ref,
  set,
  update,
  type Unsubscribe,
} from "firebase/database";

function requestRef(requestId: string) {
  return ref(getRealtimeDatabase(), `requests/${requestId}`);
}

function parseRequests(value: unknown): RideRequest[] {
  if (!value || typeof value !== "object") return [];
  return Object.values(value as Record<string, RideRequest>).sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export function subscribeRequests(
  onChange: (requests: RideRequest[]) => void,
): Unsubscribe {
  return onValue(ref(getRealtimeDatabase(), "requests"), (snap) => {
    onChange(snap.exists() ? parseRequests(snap.val()) : []);
  });
}

export async function createRideRequest(input: {
  passenger: UserProfile;
  pickup: Place;
  dropoff: Place;
  fare: number;
  currency: string;
}): Promise<RideRequest> {
  const request: RideRequest = {
    id: newRequestId(),
    passengerId: input.passenger.uid,
    passengerName: input.passenger.fullName,
    pickup: input.pickup,
    dropoff: input.dropoff,
    fare: input.fare,
    currency: input.currency,
    status: "open",
    createdAt: Date.now(),
  };
  await set(requestRef(request.id), stripUndefined(request));
  return request;
}

export async function acceptRideRequest(
  requestId: string,
  driver: UserProfile,
): Promise<void> {
  const snap = await get(requestRef(requestId));
  if (!snap.exists()) return;
  const current = snap.val() as RideRequest;
  if (current.status !== "open") return;

  await update(requestRef(requestId), {
    status: "accepted_by_driver",
    driverId: driver.uid,
    driverName: driver.fullName,
  });
}

export async function rejectRideRequest(requestId: string): Promise<void> {
  const snap = await get(requestRef(requestId));
  if (!snap.exists()) return;
  const current = snap.val() as RideRequest;
  if (current.status !== "open") return;

  await update(requestRef(requestId), { status: "rejected" });
}

export async function confirmRideRequest(
  requestId: string,
  passengerUid: string,
): Promise<RideRequest | null> {
  const snap = await get(requestRef(requestId));
  if (!snap.exists()) return null;
  const current = snap.val() as RideRequest;
  if (
    current.status !== "accepted_by_driver" ||
    current.passengerId !== passengerUid
  ) {
    return null;
  }

  await update(requestRef(requestId), { status: "confirmed" });
  return { ...current, status: "confirmed" };
}

export async function cancelRideRequest(
  requestId: string,
  uid: string,
): Promise<void> {
  const snap = await get(requestRef(requestId));
  if (!snap.exists()) return;
  const current = snap.val() as RideRequest;
  if (current.passengerId !== uid && current.driverId !== uid) return;

  await update(requestRef(requestId), { status: "cancelled" });
}

export async function setRideRequest(request: RideRequest): Promise<void> {
  await set(requestRef(request.id), stripUndefined(request));
}
