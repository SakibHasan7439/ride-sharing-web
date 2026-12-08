"use client";
/* eslint-disable react-hooks/set-state-in-effect -- keep the input text in sync with the controlled Place value and clear stale provider results. */

import {
  Briefcase,
  House,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  Star,
  X,
} from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { LatLng as GeoCoordinate, Place } from "@/types/geo";
import type { SavedPlace } from "@/types/savedPlace";
import { packagePlacePresets } from "@/constants/placePresets";
import { useSavedPlaces } from "@/hooks/useSavedPlaces";
import { loadGoogleMaps, type PlacePredictionObject } from "@/lib/google/maps";
import { cn } from "@/lib/utils";

type Option = {
  key: string;
  title: string;
  detail: string;
  group: "saved" | "popular" | "search";
  icon: "home" | "work" | "star" | "pin";
  pick: () => Promise<Place> | Place;
};

const optionIcons = { home: House, work: Briefcase, star: Star, pin: MapPin };

type PlacesLibrary = {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (
      request: Record<string, unknown>,
    ) => Promise<{
      suggestions?: Array<{ placePrediction?: PlacePredictionObject }>;
    }>;
  };
};

/**
 * Place picker: Google Places autocomplete, saved places, popular Dhaka
 * presets and browser geolocation. Implements the ARIA combobox pattern.
 */
export function PlaceSearch({
  label,
  value,
  onChange,
  placeholder = "Search a place in Dhaka",
  error: fieldError,
  id: idProp,
}: {
  label: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
  placeholder?: string;
  error?: string;
  id?: string;
}) {
  const autoId = useId();
  const id = idProp ?? `place-${autoId}`;
  const listId = `${id}-listbox`;
  const { home, work, shortcuts } = useSavedPlaces();
  const [query, setQuery] = useState(value?.name || "");
  const [predictions, setPredictions] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const session = useRef<object | null>(null);
  const requestNo = useRef(0);
  const root = useRef<HTMLDivElement>(null);

  const saved = useMemo(
    () =>
      [home, work, ...shortcuts].filter((item): item is SavedPlace =>
        Boolean(item),
      ),
    [home, work, shortcuts],
  );
  const trimmed = query.trim();

  useEffect(() => {
    setQuery(value?.name || "");
  }, [value?.id, value?.name]);

  useEffect(() => {
    if (trimmed.length < 2 || trimmed === value?.name) {
      setPredictions([]);
      setSearching(false);
      return;
    }
    const current = ++requestNo.current;
    const timer = setTimeout(async () => {
      setSearching(true);
      setError("");
      try {
        const maps = await loadGoogleMaps();
        const libs = (await maps.importLibrary("places")) as PlacesLibrary;
        session.current ||= new libs.AutocompleteSessionToken();
        const result =
          await libs.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            language: "en",
            region: "bd",
            includedRegionCodes: ["bd"],
            locationBias: {
              center: { lat: 23.7806, lng: 90.407 },
              radius: 35000,
            },
            sessionToken: session.current,
          });
        if (current !== requestNo.current) return;
        setPredictions(
          (result.suggestions || []).flatMap((item, index) => {
            const prediction = item.placePrediction;
            if (!prediction) return [];
            const text =
              prediction.structuredFormat?.mainText?.text ||
              prediction.text?.text ||
              "";
            return [
              {
                key: prediction.placeId || `${text}-${index}`,
                title: text,
                detail: prediction.structuredFormat?.secondaryText?.text || "",
                group: "search" as const,
                icon: "pin" as const,
                pick: async () => {
                  const place = prediction.toPlace();
                  await place.fetchFields({
                    fields: [
                      "id",
                      "displayName",
                      "formattedAddress",
                      "location",
                    ],
                  });
                  const location = place.location;
                  if (!location)
                    throw new Error(
                      "This place has no map location. Try another result.",
                    );
                  return {
                    id: place.id || prediction.placeId || text,
                    name: place.displayName || text,
                    subtitle: place.formattedAddress || text,
                    coordinate: {
                      latitude: location.lat(),
                      longitude: location.lng(),
                    },
                  } satisfies Place;
                },
              },
            ];
          }),
        );
      } catch (cause) {
        if (current === requestNo.current)
          setError(
            cause instanceof Error
              ? cause.message
              : "Place search is unavailable right now.",
          );
      } finally {
        if (current === requestNo.current) setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [trimmed, value?.name]);

  const options = useMemo<Option[]>(() => {
    if (trimmed.length >= 2 && trimmed !== value?.name) return predictions;
    const needle = trimmed.toLowerCase();
    const savedOptions: Option[] = saved.map((row) => ({
      key: row.id,
      title: row.label,
      detail: row.place.subtitle,
      group: "saved",
      icon:
        row.kind === "home" ? "home" : row.kind === "work" ? "work" : "star",
      pick: () => row.place,
    }));
    const popular: Option[] = packagePlacePresets
      .filter(
        (place) =>
          !needle ||
          trimmed === value?.name ||
          `${place.name} ${place.subtitle}`.toLowerCase().includes(needle),
      )
      .slice(0, 5)
      .map((place) => ({
        key: place.id,
        title: place.name,
        detail: place.subtitle,
        group: "popular",
        icon: "pin",
        pick: () => place,
      }));
    return [...savedOptions, ...popular];
  }, [trimmed, value?.name, predictions, saved]);

  const expanded = open && options.length > 0;

  useEffect(() => {
    setActive(-1);
  }, [options]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  async function choose(option: Option) {
    try {
      const place = await option.pick();
      onChange(place);
      setQuery(place.name);
      setPredictions([]);
      setOpen(false);
      session.current = null;
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not select that place.",
      );
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(options.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter" && expanded && active >= 0) {
      event.preventDefault();
      void choose(options[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation)
      return setError("Location is not available in this browser.");
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinate: GeoCoordinate = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        onChange({
          id: `browser_${coordinate.latitude.toFixed(5)}_${coordinate.longitude.toFixed(5)}`,
          name: "Current location",
          subtitle: `https://maps.google.com/?q=${coordinate.latitude},${coordinate.longitude}`,
          coordinate,
        });
        setQuery("Current location");
        setOpen(false);
        setLocating(false);
      },
      (reason) => {
        setError(
          reason.code === reason.PERMISSION_DENIED
            ? "Location permission was denied. Search for the place instead."
            : reason.message || "Could not access your location.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  const shownError = error || fieldError;

  return (
    <div ref={root} className="relative grid content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-fg">
        {label}
      </label>
      <div
        className={cn(
          "flex h-10 items-center gap-2 rounded-lg border bg-surface-3 pr-1 pl-3 transition-[border-color,box-shadow] focus-within:border-accent/70 focus-within:ring-3 focus-within:ring-accent/15",
          shownError
            ? "border-danger/70"
            : "border-line-strong hover:border-fg-subtle/40",
        )}
      >
        {searching ? (
          <Loader2
            className="size-4 shrink-0 animate-spin text-fg-subtle"
            aria-hidden="true"
          />
        ) : (
          <Search
            className="size-4 shrink-0 text-fg-subtle"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            expanded && active >= 0 ? `${id}-option-${active}` : undefined
          }
          aria-invalid={shownError ? true : undefined}
          aria-describedby={shownError ? `${id}-error` : undefined}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            if (!event.target.value) onChange(null);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
        />
        {query && (
          <button
            type="button"
            className="grid size-8 shrink-0 place-items-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setQuery("");
              onChange(null);
              setOpen(true);
            }}
          >
            <X className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-md text-fg-subtle hover:bg-accent/10 hover:text-accent disabled:opacity-50"
          aria-label="Use my current location"
          title="Use my current location"
          onClick={useCurrentLocation}
          disabled={locating}
        >
          {locating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LocateFixed className="size-4" />
          )}
        </button>
      </div>
      {shownError && (
        <p id={`${id}-error`} className="text-xs text-danger" role="alert">
          {shownError}
        </p>
      )}
      <div
        id={listId}
        role="listbox"
        aria-label={`${label} suggestions`}
        hidden={!expanded}
        className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-line-strong bg-surface-2 p-1 shadow-popover animate-in fade-in slide-in-from-top-1 duration-150"
      >
        {options.map((option, index) => {
          const Icon = optionIcons[option.icon];
          const startsGroup =
            index === 0 || options[index - 1].group !== option.group;
          const heading =
            startsGroup && option.group !== "search"
              ? option.group === "saved"
                ? "Saved places"
                : "Popular in Dhaka"
              : null;
          return (
            <div key={option.key}>
              {heading && (
                <p
                  className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-fg-subtle"
                  aria-hidden="true"
                >
                  {heading}
                </p>
              )}
              <div
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => void choose(option)}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2",
                  index === active ? "bg-surface-3" : "",
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 size-4 shrink-0",
                    option.group === "saved" ? "text-accent" : "text-fg-subtle",
                  )}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-fg">
                    {option.title}
                  </span>
                  {option.detail && (
                    <span className="block truncate text-xs text-fg-muted">
                      {option.detail}
                    </span>
                  )}
                </span>
              </div>
            </div>
          );
        })}
        {options.length > 0 && options[0].group === "search" && (
          <p className="px-2.5 pt-1.5 pb-1 text-right text-[10px] text-fg-subtle">
            Powered by Google
          </p>
        )}
      </div>
    </div>
  );
}
