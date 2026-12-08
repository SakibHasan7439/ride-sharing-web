"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import { newSeatRequestId } from "@/lib/firebase/ids";
import {
  adjustPackageSeats,
  getRidePackage,
  isPackageJoinable,
} from "@/lib/firebase/packages";
import { stripUndefined } from "@/lib/firebase/sanitize";
import { shortPlaceLabel } from "@/lib/packages/labels";
import type {
  RidePackage,
  RideRequestStatus,
  SeatRequest,
  UserProfile,
} from "@/types/ride";
import {
  get,
  onValue,
  ref,
  runTransaction,
  set,
  type Unsubscribe,
} from "firebase/database";

function seatRef(id: string) {
  return ref(getRealtimeDatabase(), `seatRequests/${id}`);
}

function parseSeatRequests(value: unknown): SeatRequest[] {
  if (!value || typeof value !== "object") return [];
  return Object.values(value as Record<string, SeatRequest>).sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export function subscribeSeatRequests(
  onChange: (requests: SeatRequest[]) => void,
): Unsubscribe {
  return onValue(ref(getRealtimeDatabase(), "seatRequests"), (snap) => {
    onChange(snap.exists() ? parseSeatRequests(snap.val()) : []);
  });
}

export async function createSeatRequest(input: {
  passenger: UserProfile;
  pkg: RidePackage;
}): Promise<SeatRequest> {
  const fresh = await getRidePackage(input.pkg.id);
  if (!fresh || !isPackageJoinable(fresh)) {
    throw new Error("This package is no longer available.");
  }
  const request: SeatRequest = {
    id: newSeatRequestId(),
    packageId: fresh.id,
    passengerId: input.passenger.uid,
    passengerName: input.passenger.fullName,
    riderId: fresh.riderId,
    riderName: fresh.riderName,
    fromLabel: shortPlaceLabel(fresh.from),
    toLabel: shortPlaceLabel(fresh.to),
    pricePerWeek: fresh.pricePerWeek,
    currency: fresh.currency,
    status: "open",
    createdAt: Date.now(),
  };
  await set(seatRef(request.id), stripUndefined(request));
  return request;
}

async function transitionSeatStatus(
  requestId: string,
  from: RideRequestStatus | RideRequestStatus[],
  to: RideRequestStatus,
  assertActor: (current: SeatRequest) => boolean,
): Promise<SeatRequest | null> {
  const allowed = new Set(Array.isArray(from) ? from : [from]);
  const result = await runTransaction(seatRef(requestId), (current) => {
    if (!current || typeof current !== "object") return current;
    const seat = current as SeatRequest;
    if (!allowed.has(seat.status) || !assertActor(seat)) {
      return;
    }
    return { ...seat, status: to };
  });

  if (!result.committed || !result.snapshot.exists()) return null;
  return result.snapshot.val() as SeatRequest;
}

/**
 * Accept = reserve a seat. Fails if no seats left.
 */
export async function acceptSeatRequest(
  requestId: string,
  riderUid: string,
): Promise<boolean> {
  const snap = await get(seatRef(requestId));
  if (!snap.exists()) return false;
  const current = snap.val() as SeatRequest;
  if (current.status !== "open" || current.riderId !== riderUid) return false;

  const reserved = await adjustPackageSeats(current.packageId, -1);
  if (!reserved) {
    throw new Error("No seats left on this package.");
  }

  const accepted = await transitionSeatStatus(
    requestId,
    "open",
    "accepted_by_driver",
    (s) => s.riderId === riderUid,
  );

  if (!accepted) {
    // Roll back reservation if status flip lost a race.
    await adjustPackageSeats(current.packageId, 1);
    return false;
  }
  return true;
}

export async function rejectSeatRequest(
  requestId: string,
  riderUid: string,
): Promise<void> {
  await transitionSeatStatus(
    requestId,
    "open",
    "rejected",
    (s) => s.riderId === riderUid,
  );
}

/**
 * Confirm after accept. Seat already reserved on accept — no second decrement.
 */
export async function confirmSeatRequest(
  requestId: string,
  passengerUid: string,
): Promise<SeatRequest | null> {
  return transitionSeatStatus(
    requestId,
    "accepted_by_driver",
    "confirmed",
    (s) => s.passengerId === passengerUid,
  );
}

/**
 * Cancel open / accepted / confirmed.
 * Releases a reserved seat when leaving accepted or confirmed.
 */
export async function cancelSeatRequest(
  requestId: string,
  uid: string,
): Promise<void> {
  const snap = await get(seatRef(requestId));
  if (!snap.exists()) return;
  const current = snap.val() as SeatRequest;
  if (current.passengerId !== uid && current.riderId !== uid) return;

  const previous = current.status;
  if (
    previous !== "open" &&
    previous !== "accepted_by_driver" &&
    previous !== "confirmed"
  ) {
    return;
  }

  const cancelled = await transitionSeatStatus(
    requestId,
    [previous],
    "cancelled",
    (s) => s.passengerId === uid || s.riderId === uid,
  );
  if (!cancelled) return;

  if (previous === "accepted_by_driver" || previous === "confirmed") {
    await adjustPackageSeats(current.packageId, 1);
  }
}

/** Reject all open/accepted asks for a package (pause/end cascade). */
export async function cancelOpenAsksForPackage(
  packageId: string,
  riderUid: string,
): Promise<void> {
  const snap = await get(ref(getRealtimeDatabase(), "seatRequests"));
  if (!snap.exists()) return;
  const all = parseSeatRequests(snap.val());
  const targets = all.filter(
    (s) =>
      s.packageId === packageId &&
      s.riderId === riderUid &&
      (s.status === "open" || s.status === "accepted_by_driver"),
  );

  for (const ask of targets) {
    if (ask.status === "accepted_by_driver") {
      await cancelSeatRequest(ask.id, riderUid);
    } else {
      await rejectSeatRequest(ask.id, riderUid);
    }
  }
}

export async function setSeatRequest(request: SeatRequest): Promise<void> {
  await set(seatRef(request.id), stripUndefined(request));
}
