"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import { newRequestId } from "@/lib/firebase/ids";
import { stripUndefined } from "@/lib/firebase/sanitize";
import type { Place } from "@/types/geo";
import type { RideRequest, UserProfile } from "@/types/ride";
import {
  onValue,
  ref,
  runTransaction,
  set,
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
): Promise<boolean> {
  const result = await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    const response = current.driverResponses?.[driver.uid];
    if (
      current.status !== "open" ||
      current.selectedDriverId !== driver.uid ||
      response?.status !== "awaiting_confirmation"
    ) {
      return;
    }

    return {
      ...current,
      status: "accepted_by_driver",
      driverId: driver.uid,
      driverName: driver.fullName,
      driverResponses: {
        ...current.driverResponses,
        [driver.uid]: {
          status: "accepted",
          fullName: driver.fullName,
          updatedAt: Date.now(),
        },
      },
    };
  });
  return result.committed;
}

export async function rejectRideRequest(
  requestId: string,
  driverUid: string,
): Promise<boolean> {
  const result = await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    const response = current.driverResponses?.[driverUid];
    if (
      current.status !== "open" ||
      current.selectedDriverId !== driverUid ||
      response?.status !== "awaiting_confirmation"
    ) {
      return;
    }

    const driverResponses = {
      ...current.driverResponses,
      [driverUid]: {
        status: "declined" as const,
        fullName: response.fullName,
        updatedAt: Date.now(),
      },
    };
    const next: RideRequest = { ...current, driverResponses };
    delete next.selectedDriverId;
    return next;
  });
  return result.committed;
}

export async function respondToRideRequest(
  requestId: string,
  driver: UserProfile,
  interested: boolean,
): Promise<boolean> {
  if (driver.role !== "driver") return false;

  const result = await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    const previous = current.driverResponses?.[driver.uid];
    if (
      current.status !== "open" ||
      current.selectedDriverId ||
      current.passengerId === driver.uid ||
      previous?.status === "declined" ||
      previous?.status === "accepted"
    ) {
      return;
    }

    return {
      ...current,
      driverResponses: {
        ...current.driverResponses,
        [driver.uid]: {
          status: interested ? "interested" : "not_interested",
          fullName: driver.fullName,
          updatedAt: Date.now(),
        },
      },
    };
  });
  return result.committed;
}

export async function selectRideRequestDriver(
  requestId: string,
  passengerUid: string,
  driverUid: string,
): Promise<boolean> {
  const result = await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    const response = current.driverResponses?.[driverUid];
    if (
      current.status !== "open" ||
      current.passengerId !== passengerUid ||
      current.selectedDriverId ||
      response?.status !== "interested"
    ) {
      return;
    }

    return {
      ...current,
      selectedDriverId: driverUid,
      driverResponses: {
        ...current.driverResponses,
        [driverUid]: {
          ...response,
          status: "awaiting_confirmation",
          updatedAt: Date.now(),
        },
      },
    };
  });
  return result.committed;
}

export async function confirmRideRequest(
  requestId: string,
  passengerUid: string,
): Promise<RideRequest | null> {
  const result = await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    if (
      current.status !== "accepted_by_driver" ||
      current.passengerId !== passengerUid
    ) {
      return;
    }
    return { ...current, status: "confirmed" };
  });

  if (!result.committed || !result.snapshot.exists()) return null;
  return result.snapshot.val() as RideRequest;
}

export async function cancelRideRequest(
  requestId: string,
  uid: string,
): Promise<void> {
  await runTransaction(requestRef(requestId), (value) => {
    if (!value || typeof value !== "object") return;
    const current = value as RideRequest;
    if (
      current.status === "cancelled" ||
      (current.passengerId !== uid && current.driverId !== uid)
    ) {
      return;
    }
    const next: RideRequest = { ...current, status: "cancelled" };
    const selectedUid = current.selectedDriverId;
    const selectedResponse = selectedUid
      ? current.driverResponses?.[selectedUid]
      : undefined;
    if (
      current.status === "open" &&
      selectedUid &&
      selectedResponse?.status === "awaiting_confirmation"
    ) {
      next.driverResponses = {
        ...current.driverResponses,
        [selectedUid]: {
          ...selectedResponse,
          status: "cancelled",
          updatedAt: Date.now(),
        },
      };
    }
    delete next.selectedDriverId;
    return next;
  });
}

export async function setRideRequest(request: RideRequest): Promise<void> {
  await set(requestRef(request.id), stripUndefined(request));
}
