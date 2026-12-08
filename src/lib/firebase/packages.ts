"use client";

import { getRealtimeDatabase } from "@/lib/firebase/client";
import { newPackageId } from "@/lib/firebase/ids";
import { stripUndefined } from "@/lib/firebase/sanitize";
import { packageEndsAt } from "@/lib/packages/labels";
import type { Place } from "@/types/geo";
import type {
  ClockTime,
  PackageLength,
  PackageStatus,
  RidePackage,
  TripType,
  UserProfile,
  VehicleType,
  Weekday,
} from "@/types/ride";
import {
  get,
  onValue,
  ref,
  remove,
  runTransaction,
  set,
  update,
  type Unsubscribe,
} from "firebase/database";

function packageRef(id: string) {
  return ref(getRealtimeDatabase(), `packages/${id}`);
}

function parsePackages(value: unknown): RidePackage[] {
  if (!value || typeof value !== "object") return [];
  return Object.values(value as Record<string, RidePackage>).sort(
    (a, b) => b.createdAt - a.createdAt,
  );
}

export function subscribePackages(
  onChange: (packages: RidePackage[]) => void,
): Unsubscribe {
  return onValue(ref(getRealtimeDatabase(), "packages"), (snap) => {
    onChange(snap.exists() ? parsePackages(snap.val()) : []);
  });
}

export type CreatePackageInput = {
  rider: UserProfile;
  from: Place;
  to: Place;
  tripType: TripType;
  goingTime?: ClockTime;
  comingTime?: ClockTime;
  weekdays: Weekday[];
  packageLength: PackageLength;
  pricePerWeek: number;
  currency?: string;
  seats: number;
  startsAt?: number;
  status?: PackageStatus;
};

export async function createRidePackage(
  input: CreatePackageInput,
): Promise<RidePackage> {
  const now = Date.now();
  const startsAt = input.startsAt ?? now;
  const vehicleType: VehicleType = input.rider.vehicleType ?? "car";
  const pkg: RidePackage = {
    id: newPackageId(),
    riderId: input.rider.uid,
    riderName: input.rider.fullName,
    vehicleType,
    from: input.from,
    to: input.to,
    tripType: input.tripType,
    goingTime: input.goingTime,
    comingTime: input.comingTime,
    weekdays: input.weekdays,
    packageLength: input.packageLength,
    pricePerWeek: input.pricePerWeek,
    currency: input.currency ?? "৳",
    seats: input.seats,
    seatsLeft: input.seats,
    status: input.status ?? "live",
    startsAt,
    endsAt: packageEndsAt(startsAt, input.packageLength),
    createdAt: now,
    updatedAt: now,
  };
  await set(packageRef(pkg.id), stripUndefined(pkg));
  return pkg;
}

export async function updateRidePackage(
  packageId: string,
  riderUid: string,
  patch: Partial<
    Pick<
      RidePackage,
      | "from"
      | "to"
      | "tripType"
      | "goingTime"
      | "comingTime"
      | "weekdays"
      | "packageLength"
      | "pricePerWeek"
      | "currency"
      | "seats"
      | "seatsLeft"
      | "status"
      | "startsAt"
      | "endsAt"
    >
  >,
): Promise<RidePackage | null> {
  const snap = await get(packageRef(packageId));
  if (!snap.exists()) return null;
  const current = snap.val() as RidePackage;
  if (current.riderId !== riderUid) return null;

  const nextStarts = patch.startsAt ?? current.startsAt;
  const nextLength = patch.packageLength ?? current.packageLength;
  const seats = patch.seats ?? current.seats;
  const seatsLeft =
    patch.seatsLeft ??
    (patch.seats != null
      ? Math.max(
          0,
          Math.min(
            seats,
            current.seatsLeft + Math.max(0, seats - current.seats),
          ),
        )
      : current.seatsLeft);

  const next: RidePackage = {
    ...current,
    ...patch,
    seats,
    seatsLeft,
    startsAt: nextStarts,
    endsAt:
      patch.endsAt ??
      (patch.packageLength || patch.startsAt
        ? packageEndsAt(nextStarts, nextLength)
        : current.endsAt),
    updatedAt: Date.now(),
  };

  await set(packageRef(packageId), stripUndefined(next));
  return next;
}

export async function setPackageStatus(
  packageId: string,
  riderUid: string,
  status: PackageStatus,
): Promise<void> {
  const snap = await get(packageRef(packageId));
  if (!snap.exists()) return;
  const current = snap.val() as RidePackage;
  if (current.riderId !== riderUid) return;
  await update(packageRef(packageId), {
    status,
    updatedAt: Date.now(),
  });
}

/**
 * Atomically adjust seatsLeft. Returns false if the change is not allowed.
 * delta -1 = reserve/take, +1 = release.
 */
export async function adjustPackageSeats(
  packageId: string,
  delta: -1 | 1,
): Promise<boolean> {
  const result = await runTransaction(packageRef(packageId), (current) => {
    if (!current || typeof current !== "object") return current;
    const pkg = current as RidePackage;
    const seats = Number(pkg.seats) || 0;
    const seatsLeft = Number(pkg.seatsLeft) || 0;
    const nextLeft = seatsLeft + delta;
    if (nextLeft < 0 || nextLeft > seats) {
      return;
    }
    if (pkg.status !== "live" && delta === -1) {
      return;
    }
    return {
      ...pkg,
      seatsLeft: nextLeft,
      updatedAt: Date.now(),
    };
  });

  return Boolean(result.committed && result.snapshot.exists());
}

export async function decrementPackageSeat(
  packageId: string,
): Promise<boolean> {
  return adjustPackageSeats(packageId, -1);
}

export async function incrementPackageSeat(
  packageId: string,
): Promise<boolean> {
  return adjustPackageSeats(packageId, 1);
}

/** True when a passenger can still ask to join. */
export function isPackageJoinable(pkg: RidePackage, now = Date.now()): boolean {
  return pkg.status === "live" && pkg.seatsLeft > 0 && pkg.endsAt >= now;
}

export async function getRidePackage(
  packageId: string,
): Promise<RidePackage | null> {
  const snap = await get(packageRef(packageId));
  return snap.exists() ? (snap.val() as RidePackage) : null;
}

export async function deleteRidePackage(
  packageId: string,
  riderUid: string,
): Promise<void> {
  const snap = await get(packageRef(packageId));
  if (!snap.exists()) return;
  const current = snap.val() as RidePackage;
  if (current.riderId !== riderUid) return;
  await remove(packageRef(packageId));
}

export async function setRidePackage(pkg: RidePackage): Promise<void> {
  await set(packageRef(pkg.id), stripUndefined(pkg));
}
