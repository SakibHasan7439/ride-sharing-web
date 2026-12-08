/**
 * Device-local "last seen" timestamps per chat thread. The RTDB schema has no
 * read receipts, so unread counts are computed per browser and never written
 * to Firebase.
 */
type SeenMap = Record<string, number>;

const PREFIX = "jatriya.chat.lastSeen.v1.";
const EMPTY: SeenMap = Object.freeze({}) as SeenMap;
const listeners = new Set<() => void>();
let cache: { key: string; raw: string | null; value: SeenMap } | null = null;

function storageKey(uid: string) {
  return `${PREFIX}${uid}`;
}

export function readSeen(uid: string | undefined): SeenMap {
  if (!uid || typeof window === "undefined") return EMPTY;
  const key = storageKey(uid);
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return EMPTY;
  }
  if (cache && cache.key === key && cache.raw === raw) return cache.value;
  let value: SeenMap = EMPTY;
  try {
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (parsed && typeof parsed === "object") {
      value = Object.fromEntries(
        Object.entries(parsed as Record<string, unknown>).filter(
          (entry): entry is [string, number] => typeof entry[1] === "number",
        ),
      );
    }
  } catch {
    value = EMPTY;
  }
  cache = { key, raw, value };
  return value;
}

export function markThreadSeen(uid: string, threadId: string, at: number) {
  const current = readSeen(uid);
  if ((current[threadId] ?? 0) >= at) return;
  try {
    window.localStorage.setItem(
      storageKey(uid),
      JSON.stringify({ ...current, [threadId]: at }),
    );
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSeen(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function emptySeen(): SeenMap {
  return EMPTY;
}
