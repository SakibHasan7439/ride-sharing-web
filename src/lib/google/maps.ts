"use client";

export type LatLng = { lat: number; lng: number };
export type GoogleBounds = { extend: (point: LatLng) => void };
export type GoogleMapObject = {
  setCenter: (center: LatLng) => void;
  setZoom: (zoom: number) => void;
  fitBounds: (bounds: GoogleBounds, padding?: number) => void;
};
export type GoogleOverlay = { setMap: (map: GoogleMapObject | null) => void };
export type MapsNamespace = {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => GoogleMapObject;
  Polyline: new (options: Record<string, unknown>) => GoogleOverlay;
  Circle: new (options: Record<string, unknown>) => GoogleOverlay;
  LatLngBounds: new () => GoogleBounds;
  importLibrary: (name: string) => Promise<unknown>;
  Route?: {
    computeRoutes: (options: Record<string, unknown>) => Promise<{
      routes?: Array<{
        path?: Array<{ lat: () => number; lng: () => number }>;
        distanceMeters?: number;
        durationMillis?: number;
      }>;
    }>;
  };
  places?: {
    AutocompleteSessionToken: new () => object;
    AutocompleteSuggestion: {
      fetchAutocompleteSuggestions: (
        request: Record<string, unknown>,
      ) => Promise<{
        suggestions?: Array<{ placePrediction?: PlacePredictionObject }>;
      }>;
    };
  };
};
export type PlacePredictionObject = {
  placeId?: string;
  text?: { text?: string };
  structuredFormat?: {
    mainText?: { text?: string };
    secondaryText?: { text?: string };
  };
  toPlace: () => {
    id?: string;
    displayName?: string;
    formattedAddress?: string;
    location?: { lat: () => number; lng: () => number };
    fetchFields: (options: { fields: string[] }) => Promise<void>;
  };
};
export type GoogleMapsWindow = Window & {
  google?: { maps?: MapsNamespace };
  __jatriyaMapsReady?: () => void;
};

let mapsPromise: Promise<MapsNamespace> | undefined;

export function loadGoogleMaps(): Promise<MapsNamespace> {
  if (typeof window === "undefined")
    return Promise.reject(new Error("Maps are only available in the browser."));
  const browserWindow = window as GoogleMapsWindow;
  const existing = browserWindow.google?.maps;
  if (existing) return Promise.resolve(existing);
  if (mapsPromise) return mapsPromise;

  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  if (!key)
    return Promise.reject(
      new Error("Map search needs a browser-restricted Google Maps key."),
    );

  mapsPromise = new Promise<MapsNamespace>((resolve, reject) => {
    browserWindow.__jatriyaMapsReady = () => {
      const maps = browserWindow.google?.maps;
      if (!maps)
        return reject(new Error("Google Maps did not finish loading."));
      resolve(maps);
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&callback=__jatriyaMapsReady`;
    script.async = true;
    script.onerror = () =>
      reject(
        new Error(
          "Could not load Google Maps. Check the key and enabled APIs.",
        ),
      );
    document.head.appendChild(script);
  }).catch((error) => {
    mapsPromise = undefined;
    throw error;
  });
  return mapsPromise!;
}
