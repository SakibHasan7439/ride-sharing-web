"use client";

import {
  get,
  onValue,
  ref,
  remove,
  set,
  update,
  type DatabaseReference,
} from "firebase/database";
import {
  firebaseErrorMessage,
  toFirebaseOperationError,
} from "@/lib/firebase/errors";
import { getRealtimeDatabase } from "@/lib/firebase/client";
import { stripUndefined } from "@/lib/firebase/sanitize";

function reference(path: string) {
  const normalized = path.replace(/^\/+|\/+$/g, "");
  if (!normalized) throw new Error("A Realtime Database path is required.");
  return ref(getRealtimeDatabase(), normalized);
}

export async function readRtdbValue<T>(path: string): Promise<T | null> {
  try {
    const snapshot = await get(reference(path));
    return snapshot.exists() ? (snapshot.val() as T) : null;
  } catch (error) {
    throw toFirebaseOperationError(
      error,
      "Could not read from Realtime Database.",
    );
  }
}

export async function writeRtdbValue<T>(path: string, value: T): Promise<void> {
  try {
    await set(reference(path), stripUndefined(value));
  } catch (error) {
    throw toFirebaseOperationError(
      error,
      "Could not save to Realtime Database.",
    );
  }
}

export async function updateRtdbValue(
  path: string,
  patch: Record<string, unknown>,
): Promise<void> {
  try {
    await update(reference(path), stripUndefined(patch));
  } catch (error) {
    throw toFirebaseOperationError(
      error,
      "Could not update Realtime Database.",
    );
  }
}

export async function removeRtdbValue(path: string): Promise<void> {
  try {
    await remove(reference(path));
  } catch (error) {
    throw toFirebaseOperationError(
      error,
      "Could not remove data from Realtime Database.",
    );
  }
}

export function subscribeRtdbValue<T>(
  path: string,
  onData: (value: T | null) => void,
  onError: (message: string) => void,
): () => void {
  let valueRef: DatabaseReference;
  try {
    valueRef = reference(path);
  } catch (error) {
    onError(
      firebaseErrorMessage(error, "Could not connect to Realtime Database."),
    );
    return () => undefined;
  }

  return onValue(
    valueRef,
    (snapshot) => onData(snapshot.exists() ? (snapshot.val() as T) : null),
    (error) =>
      onError(
        firebaseErrorMessage(error, "Could not read live database updates."),
      ),
  );
}
