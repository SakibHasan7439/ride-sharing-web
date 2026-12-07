import type { Place } from '@/types/geo';

/** Home/Work are singletons; shortcuts are open-ended frequent destinations. */
export type SavedPlaceKind = 'home' | 'work' | 'shortcut';

export type SavedPlace = {
  id: string;
  kind: SavedPlaceKind;
  /** Display title — "Home", "Work", or a custom shortcut name. */
  label: string;
  place: Place;
  updatedAt: number;
};

export type SavedPlacesState = {
  home: SavedPlace | null;
  work: SavedPlace | null;
  shortcuts: SavedPlace[];
};
