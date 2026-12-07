import type { Place } from '@/types/geo';

const gulshan: Place = {
  id: 'place_gulshan',
  name: 'Gulshan',
  subtitle: 'Gulshan 2, Dhaka',
  coordinate: { latitude: 23.7925, longitude: 90.4078 },
};

const banani: Place = {
  id: 'place_banani',
  name: 'Banani',
  subtitle: 'Road 11, Banani',
  coordinate: { latitude: 23.7937, longitude: 90.4066 },
};

const badda: Place = {
  id: 'place_badda',
  name: 'Badda',
  subtitle: 'Merul Badda, Dhaka',
  coordinate: { latitude: 23.7686, longitude: 90.4255 },
};

const dhanmondi: Place = {
  id: 'place_dhanmondi',
  name: 'Dhanmondi',
  subtitle: 'Road 27, Dhanmondi',
  coordinate: { latitude: 23.7461, longitude: 90.3742 },
};

const mirpur: Place = {
  id: 'place_mirpur',
  name: 'Mirpur',
  subtitle: 'Mirpur 10, Dhaka',
  coordinate: { latitude: 23.8067, longitude: 90.3683 },
};

const uttara: Place = {
  id: 'place_uttara',
  name: 'Uttara',
  subtitle: 'Sector 7, Uttara',
  coordinate: { latitude: 23.8759, longitude: 90.3795 },
};

const motijheel: Place = {
  id: 'place_motijheel',
  name: 'Motijheel',
  subtitle: 'CBD, Motijheel',
  coordinate: { latitude: 23.733, longitude: 90.4172 },
};

const mohammadpur: Place = {
  id: 'place_mohammadpur',
  name: 'Mohammadpur',
  subtitle: 'Town Hall, Mohammadpur',
  coordinate: { latitude: 23.7571, longitude: 90.3615 },
};

const bashundhara: Place = {
  id: 'place_bashundhara',
  name: 'Bashundhara',
  subtitle: 'Block A, Bashundhara R/A',
  coordinate: { latitude: 23.8151, longitude: 90.4343 },
};

const airport: Place = {
  id: 'place_hsia',
  name: 'Hazrat Shahjalal Airport',
  subtitle: 'Terminal 1 · Departure',
  coordinate: { latitude: 23.8433, longitude: 90.3978 },
};

/** Common Dhaka From / To areas for packages and Find a ride. */
export const packagePlacePresets: Place[] = [
  gulshan,
  banani,
  badda,
  dhanmondi,
  mirpur,
  uttara,
  motijheel,
  mohammadpur,
  bashundhara,
  airport,
];

/** Filter presets by typed query (name / subtitle). */
export function filterPlacePresets(
  query: string,
  options?: { excludeId?: string },
): Place[] {
  const q = query.trim().toLowerCase();
  const base = packagePlacePresets.filter(
    (place) => place.id !== options?.excludeId,
  );
  if (q.length < 1) return base;
  return base.filter(
    (place) =>
      place.name.toLowerCase().includes(q) ||
      place.subtitle.toLowerCase().includes(q),
  );
}
