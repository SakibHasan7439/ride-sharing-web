import type { Place } from "@/types/geo";
import type {
  SavedPlace,
  SavedPlaceKind,
  SavedPlacesState,
} from "@/types/savedPlace";

const STORAGE_KEY = "jatriya.savedPlaces.v1";
const EMPTY: SavedPlacesState = { home: null, work: null, shortcuts: [] };
function read(): SavedPlacesState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<SavedPlacesState>;
    const isPlace = (v: unknown): v is Place =>
      Boolean(
        v &&
        typeof v === "object" &&
        typeof (v as Place).id === "string" &&
        typeof (v as Place).name === "string" &&
        typeof (v as Place).coordinate?.latitude === "number" &&
        typeof (v as Place).coordinate?.longitude === "number",
      );
    const valid = (v: unknown, kind: SavedPlaceKind): v is SavedPlace =>
      Boolean(
        v &&
        typeof v === "object" &&
        (v as SavedPlace).kind === kind &&
        isPlace((v as SavedPlace).place),
      );
    return {
      home: valid(parsed.home, "home") ? parsed.home : null,
      work: valid(parsed.work, "work") ? parsed.work : null,
      shortcuts: Array.isArray(parsed.shortcuts)
        ? parsed.shortcuts
            .filter((v): v is SavedPlace => valid(v, "shortcut"))
            .slice(0, 12)
        : [],
    };
  } catch {
    return EMPTY;
  }
}
function persist(state: SavedPlacesState) {
  if (typeof window === "undefined")
    throw new Error("Saved places are only available in the browser.");
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  return state;
}
function id(kind: SavedPlaceKind) {
  return `saved_${kind}_${Date.now().toString(36)}`;
}
export async function loadSavedPlaces() {
  return read();
}
export async function upsertSavedPlace(input: {
  kind: SavedPlaceKind;
  place: Place;
  label?: string;
  id?: string;
}) {
  const state = read(),
    now = Date.now(),
    label =
      input.label?.trim() ||
      (input.kind === "home"
        ? "Home"
        : input.kind === "work"
          ? "Work"
          : input.place.name);
  if (input.kind === "home")
    return persist({
      ...state,
      home: {
        id: state.home?.id || id("home"),
        kind: "home",
        label: "Home",
        place: input.place,
        updatedAt: now,
      },
    });
  if (input.kind === "work")
    return persist({
      ...state,
      work: {
        id: state.work?.id || id("work"),
        kind: "work",
        label: "Work",
        place: input.place,
        updatedAt: now,
      },
    });
  const index = input.id
    ? state.shortcuts.findIndex((row) => row.id === input.id)
    : -1;
  if (index >= 0) {
    const next = [...state.shortcuts];
    next[index] = { ...next[index], label, place: input.place, updatedAt: now };
    return persist({ ...state, shortcuts: next });
  }
  return persist({
    ...state,
    shortcuts: [
      {
        id: id("shortcut"),
        kind: "shortcut" as const,
        label,
        place: input.place,
        updatedAt: now,
      },
      ...state.shortcuts,
    ].slice(0, 12),
  });
}
export async function removeSavedPlace(rowId: string) {
  const state = read();
  if (state.home?.id === rowId) return persist({ ...state, home: null });
  if (state.work?.id === rowId) return persist({ ...state, work: null });
  return persist({
    ...state,
    shortcuts: state.shortcuts.filter((row) => row.id !== rowId),
  });
}
