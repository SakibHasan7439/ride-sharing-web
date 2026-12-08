"use client";
/* eslint-disable react-hooks/set-state-in-effect -- hydrate browser storage after mount to avoid server-side window access. */

import { useCallback, useEffect, useState } from "react";
import {
  loadSavedPlaces,
  removeSavedPlace,
  upsertSavedPlace,
} from "@/lib/savedPlaces/storage";
import type { Place } from "@/types/geo";
import type { SavedPlaceKind, SavedPlacesState } from "@/types/savedPlace";

const empty: SavedPlacesState = { home: null, work: null, shortcuts: [] };
export function useSavedPlaces() {
  const [state, setState] = useState(empty);
  const [ready, setReady] = useState(false);
  const refresh = useCallback(async () => {
    setState(await loadSavedPlaces());
    setReady(true);
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const save = useCallback(
    async (input: {
      kind: SavedPlaceKind;
      place: Place;
      label?: string;
      id?: string;
    }) => {
      const next = await upsertSavedPlace(input);
      setState(next);
      return next;
    },
    [],
  );
  const remove = useCallback(async (id: string) => {
    const next = await removeSavedPlace(id);
    setState(next);
    return next;
  }, []);
  return { ready, ...state, save, remove, refresh };
}
