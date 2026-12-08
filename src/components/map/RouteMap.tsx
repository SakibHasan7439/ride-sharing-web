"use client";
/* eslint-disable react-hooks/set-state-in-effect -- reset route state when the requested endpoints change. */

import { MapPin, Route as RouteIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LatLng, Place } from "@/types/geo";
import {
  loadGoogleMaps,
  type GoogleMapObject,
  type GoogleOverlay,
  type MapsNamespace,
} from "@/lib/google/maps";
import { cn } from "@/lib/utils";

const DARK_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#16181c" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a8a94" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#111215" }] },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#25272c" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#33353b" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0c1a1f" }],
  },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

function pointsKey(places: Place[]) {
  return places
    .map(
      (place) =>
        `${place.coordinate.latitude.toFixed(6)},${place.coordinate.longitude.toFixed(6)}`,
    )
    .join("|");
}

/**
 * Google map with endpoint markers and a driving route. Effects are keyed on
 * the coordinates (not array identity) so re-renders never trigger extra
 * billable Routes API requests.
 */
export function RouteMap({
  places,
  route,
  height = 260,
  className,
}: {
  places: Place[];
  route?: LatLng[];
  height?: number;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<GoogleMapObject | null>(null);
  const overlays = useRef<GoogleOverlay[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [routeError, setRouteError] = useState("");
  const [computedRoute, setComputedRoute] = useState<LatLng[]>([]);
  const [summary, setSummary] = useState("");
  const key = pointsKey(places);
  const endpoints = useMemo(
    () => places.map((place) => place.coordinate),
    [key],
  ); // eslint-disable-line react-hooks/exhaustive-deps -- keyed on coordinates on purpose.
  const hasPlaces = endpoints.length > 0;

  useEffect(() => {
    if (!hasPlaces) {
      // The map host unmounts while no places are chosen; start fresh next time.
      overlays.current = [];
      map.current = null;
      setMapReady(false);
      return;
    }
    if (!host.current || map.current) return;
    let active = true;
    loadGoogleMaps()
      .then((maps) => {
        if (!active || !host.current) return;
        map.current = new maps.Map(host.current, {
          center: { lat: endpoints[0].latitude, lng: endpoints[0].longitude },
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          gestureHandling: "cooperative",
          styles: DARK_STYLE,
          backgroundColor: "#16181c",
          clickableIcons: false,
        });
        setMapReady(true);
        setMapError("");
      })
      .catch(
        (cause) =>
          active &&
          setMapError(
            cause instanceof Error ? cause.message : "The map is unavailable.",
          ),
      );
    return () => {
      active = false;
    };
  }, [hasPlaces, endpoints]);

  useEffect(
    () => () => {
      overlays.current.forEach((item) => item.setMap(null));
      overlays.current = [];
      map.current = null;
    },
    [],
  );

  useEffect(() => {
    setComputedRoute([]);
    setSummary("");
    setRouteError("");
    if (endpoints.length < 2 || route?.length) return;
    let active = true;
    loadGoogleMaps()
      .then(async (maps) => {
        const library = (await maps.importLibrary("routes")) as {
          Route?: NonNullable<MapsNamespace["Route"]>;
        };
        const routeApi = library.Route ?? maps.Route;
        if (!routeApi)
          throw new Error("Driving routes are not enabled for this map key.");
        const result = await routeApi.computeRoutes({
          origin: { lat: endpoints[0].latitude, lng: endpoints[0].longitude },
          destination: {
            lat: endpoints[1].latitude,
            lng: endpoints[1].longitude,
          },
          travelMode: "DRIVING",
          fields: ["path", "distanceMeters", "durationMillis"],
        });
        const best = result.routes?.[0];
        if (!best?.path?.length)
          throw new Error("No driving route was found between these places.");
        if (!active) return;
        setComputedRoute(
          best.path.map((point) => ({
            latitude: point.lat(),
            longitude: point.lng(),
          })),
        );
        if (best.distanceMeters != null)
          setSummary(
            `${(best.distanceMeters / 1000).toFixed(1)} km${best.durationMillis != null ? ` · about ${Math.max(1, Math.round(best.durationMillis / 60000))} min` : ""}`,
          );
      })
      .catch((cause) => {
        if (!active) return;
        // Raw Google errors (e.g. ROUTES_COMPUTE_ROUTES: PERMISSION_DENIED when the key lacks the Routes API)
        // are for developers; riders get a plain message and still see both endpoints.
        console.warn("[RouteMap] driving route unavailable", cause);
        setRouteError("Road route unavailable. Showing start and end points.");
      });
    return () => {
      active = false;
    };
  }, [endpoints, route]);

  useEffect(() => {
    const instance = map.current;
    const maps = (window as Window & { google?: { maps?: MapsNamespace } })
      .google?.maps;
    if (!mapReady || !instance || !maps) return;
    overlays.current.forEach((item) => item.setMap(null));
    const items: GoogleOverlay[] = [];
    const bounds = new maps.LatLngBounds();
    endpoints.forEach((point, index) => {
      const center = { lat: point.latitude, lng: point.longitude };
      bounds.extend(center);
      items.push(
        new maps.Circle({
          map: instance,
          center,
          radius: 90,
          strokeColor: index ? "#a78bfa" : "#2dd4bf",
          strokeWeight: 3,
          strokeOpacity: 1,
          fillColor: index ? "#a78bfa" : "#2dd4bf",
          fillOpacity: 0.85,
          zIndex: 2,
        }),
      );
    });
    const path = route?.length ? route : computedRoute;
    if (path.length > 1) {
      path.forEach((point) =>
        bounds.extend({ lat: point.latitude, lng: point.longitude }),
      );
      items.push(
        new maps.Polyline({
          map: instance,
          path: path.map((point) => ({
            lat: point.latitude,
            lng: point.longitude,
          })),
          geodesic: false,
          strokeColor: "#2dd4bf",
          strokeOpacity: 0.9,
          strokeWeight: 4,
          zIndex: 1,
        }),
      );
    }
    if (endpoints.length > 1) instance.fitBounds(bounds, 48);
    else if (endpoints[0]) {
      instance.setCenter({
        lat: endpoints[0].latitude,
        lng: endpoints[0].longitude,
      });
      instance.setZoom(14);
    }
    overlays.current = items;
  }, [mapReady, endpoints, route, computedRoute]);

  if (!hasPlaces) {
    return (
      <div
        className={cn(
          "grid place-items-center rounded-xl border border-dashed border-line-strong bg-surface-2/50 px-6 text-center",
          className,
        )}
        style={{ height }}
      >
        <div>
          <MapPin
            className="mx-auto size-5 text-fg-subtle"
            aria-hidden="true"
          />
          <p className="mt-2 text-[13px] text-fg-muted">
            Choose a start and destination to preview the route.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-line bg-surface-2",
        className,
      )}
      style={{ height }}
    >
      <div
        ref={host}
        className="size-full"
        role="img"
        aria-label={`Map of the route from ${places[0]?.name ?? "start"}${places[1] ? ` to ${places[1].name}` : ""}`}
      />
      {!mapReady && !mapError && (
        <div
          className="absolute inset-0 animate-shimmer bg-surface-3/60"
          aria-hidden="true"
        />
      )}
      {summary && (
        <span
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-canvas/90 px-2.5 py-1 text-xs font-medium text-fg backdrop-blur"
          role="status"
        >
          <RouteIcon className="size-3.5 text-accent" aria-hidden="true" />{" "}
          {summary}
        </span>
      )}
      {mapError ? (
        <p
          className="absolute inset-3 grid place-items-center rounded-lg border border-line-strong bg-canvas/90 px-3 py-2 text-center text-xs text-fg-muted backdrop-blur"
          role="status"
        >
          {mapError}
        </p>
      ) : (
        routeError && (
          <span
            className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-full border border-line-strong bg-canvas/90 px-2.5 py-1 text-xs text-fg-muted backdrop-blur"
            role="status"
          >
            {routeError}
          </span>
        )
      )}
    </div>
  );
}
