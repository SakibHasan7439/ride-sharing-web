/** Geographic coordinate for MapView / routing. */
export type LatLng = { latitude: number; longitude: number };

/** @deprecated Prefer LatLng — kept for gradual migration aliases */
export type MapPoint = LatLng;

export type Place = {
  id: string;
  name: string;
  subtitle: string;
  coordinate: LatLng;
};
