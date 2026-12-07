import type { LatLng } from '@/types/geo';
import type {
  FindARide,
  PackageMatch,
  RidePackage,
  TripType,
  Weekday,
} from '@/types/ride';

/** Tight match band (what users already trust). */
const TIGHT_RADIUS_KM = 1.5;
const TIGHT_TIME_MIN = 30;

/** Soft outer band — used when tight results are scarce. */
const WIDE_RADIUS_KM = 3.5;
const WIDE_TIME_MIN = 55;

/** How many tight matches before we skip showing wider ones. */
const MIN_TIGHT_BEFORE_WIDEN = 3;

/** Corridor: max distance from passenger places to the rider’s line. */
const CORRIDOR_RADIUS_KM = 1.8;

type PlaceFit =
  | { kind: 'endpoint'; fromKm: number; toKm: number; distanceKm: number }
  | {
      kind: 'corridor';
      fromKm: number;
      toKm: number;
      distanceKm: number;
      /** 0–1 progress along rider corridor (passenger from → to). */
      span: number;
    };

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

/** Haversine distance in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function clockToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

function sharedWeekdays(a: Weekday[], b: Weekday[]): number {
  const set = new Set(a);
  return b.filter((d) => set.has(d)).length;
}

/** Project point P onto segment AB; returns distance km and t in [0,1]. */
function pointToSegment(
  p: LatLng,
  a: LatLng,
  b: LatLng,
): { distKm: number; t: number } {
  const ax = a.longitude;
  const ay = a.latitude;
  const bx = b.longitude;
  const by = b.latitude;
  const px = p.longitude;
  const py = p.latitude;
  const abx = bx - ax;
  const aby = by - ay;
  const abLen2 = abx * abx + aby * aby;
  if (abLen2 < 1e-18) {
    return { distKm: haversineKm(p, a), t: 0 };
  }
  let t = ((px - ax) * abx + (py - ay) * aby) / abLen2;
  t = Math.max(0, Math.min(1, t));
  const closest: LatLng = {
    latitude: ay + t * aby,
    longitude: ax + t * abx,
  };
  return { distKm: haversineKm(p, closest), t };
}

function endpointFit(
  need: FindARide,
  pkg: RidePackage,
  radiusKm: number,
): PlaceFit | null {
  const fromKm = haversineKm(need.from.coordinate, pkg.from.coordinate);
  const toKm = haversineKm(need.to.coordinate, pkg.to.coordinate);
  if (fromKm > radiusKm || toKm > radiusKm) return null;
  return {
    kind: 'endpoint',
    fromKm,
    toKm,
    distanceKm: (fromKm + toKm) / 2,
  };
}

/**
 * Passenger From→To lies along the rider corridor (same direction).
 * For Coming packages, corridor runs return direction (pkg.to → pkg.from).
 */
function corridorFit(
  need: FindARide,
  start: LatLng,
  end: LatLng,
  radiusKm: number,
): PlaceFit | null {
  const fromSeg = pointToSegment(need.from.coordinate, start, end);
  const toSeg = pointToSegment(need.to.coordinate, start, end);
  if (fromSeg.distKm > radiusKm || toSeg.distKm > radiusKm) return null;
  // Same direction along the rider’s line (sub-trip).
  if (toSeg.t <= fromSeg.t + 0.02) return null;
  return {
    kind: 'corridor',
    fromKm: fromSeg.distKm,
    toKm: toSeg.distKm,
    distanceKm: (fromSeg.distKm + toSeg.distKm) / 2,
    span: toSeg.t - fromSeg.t,
  };
}

function bestPlaceFit(
  need: FindARide,
  pkg: RidePackage,
  radiusKm: number,
): PlaceFit | null {
  const endpoint = endpointFit(need, pkg, radiusKm);

  const corridors: PlaceFit[] = [];
  if (pkg.tripType === 'going' || pkg.tripType === 'round_trip') {
    const fit = corridorFit(
      need,
      pkg.from.coordinate,
      pkg.to.coordinate,
      Math.min(radiusKm, CORRIDOR_RADIUS_KM),
    );
    if (fit) corridors.push(fit);
  }
  if (pkg.tripType === 'coming' || pkg.tripType === 'round_trip') {
    const fit = corridorFit(
      need,
      pkg.to.coordinate,
      pkg.from.coordinate,
      Math.min(radiusKm, CORRIDOR_RADIUS_KM),
    );
    if (fit) corridors.push(fit);
  }

  const candidates = [endpoint, ...corridors].filter(Boolean) as PlaceFit[];
  if (candidates.length === 0) return null;
  return candidates.reduce((best, next) =>
    next.distanceKm < best.distanceKm ? next : best,
  );
}

/**
 * Direction-aware leave time: Going uses starting time, Coming uses returning,
 * Round Trip picks the closer leg to the passenger’s leaveAround.
 */
export function bestTimeDeltaMinutes(
  needLeave: number,
  tripType: TripType,
  goingTime?: string,
  comingTime?: string,
): number | null {
  const deltas: number[] = [];
  if (
    (tripType === 'going' || tripType === 'round_trip') &&
    goingTime
  ) {
    deltas.push(Math.abs(clockToMinutes(goingTime) - needLeave));
  }
  if (
    (tripType === 'coming' || tripType === 'round_trip') &&
    comingTime
  ) {
    deltas.push(Math.abs(clockToMinutes(comingTime) - needLeave));
  }
  // Fallback if times missing for the declared type
  if (deltas.length === 0 && goingTime) {
    deltas.push(Math.abs(clockToMinutes(goingTime) - needLeave));
  }
  if (deltas.length === 0 && comingTime) {
    deltas.push(Math.abs(clockToMinutes(comingTime) - needLeave));
  }
  if (deltas.length === 0) return null;
  return Math.min(...deltas);
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function softScore(input: {
  sharedDays: number;
  needDays: number;
  timeDeltaMinutes: number;
  distanceKm: number;
  pricePerWeek: number;
  priceBaseline: number;
  riderRating: number;
  seatsLeft: number;
  placeKind: PlaceFit['kind'];
}): number {
  const dayRatio =
    input.needDays > 0 ? input.sharedDays / input.needDays : 0;
  const timeScore = 1 - clamp01(input.timeDeltaMinutes / WIDE_TIME_MIN);
  const distScore = 1 - clamp01(input.distanceKm / WIDE_RADIUS_KM);
  const priceScore =
    input.priceBaseline > 0
      ? clamp01(1 - (input.pricePerWeek - input.priceBaseline * 0.5) /
          (input.priceBaseline * 1.5))
      : 0.5;
  const ratingScore = clamp01(input.riderRating / 5);
  const seatsScore = clamp01(input.seatsLeft / 3);
  const corridorBonus = input.placeKind === 'corridor' ? 0.04 : 0;

  return (
    100 *
    clamp01(
      0.3 * dayRatio +
        0.24 * timeScore +
        0.26 * distScore +
        0.1 * priceScore +
        0.07 * ratingScore +
        0.03 * seatsScore +
        corridorBonus,
    )
  );
}

function matchTier(
  distanceKm: number,
  timeDeltaMinutes: number,
  sharedDays: number,
  needDays: number,
): PackageMatch['tier'] {
  const dayOk = sharedDays >= Math.max(1, Math.ceil(needDays * 0.5));
  if (
    distanceKm <= 1.0 &&
    timeDeltaMinutes <= 15 &&
    sharedDays >= needDays &&
    needDays > 0
  ) {
    return 'great';
  }
  if (
    distanceKm <= TIGHT_RADIUS_KM &&
    timeDeltaMinutes <= TIGHT_TIME_MIN &&
    dayOk
  ) {
    return 'good';
  }
  return 'wider';
}

/** Scannable match factors — tier lives on the badge, not repeated here. */
export function formatMatchFactors(input: {
  placeKind: PlaceFit['kind'];
  distanceKm: number;
  timeDeltaMinutes: number;
  sharedDays: number;
  needDays: number;
}): string[] {
  const place =
    input.placeKind === 'corridor'
      ? input.distanceKm < 0.35
        ? 'On your route'
        : `Along route · ${input.distanceKm.toFixed(1)} km`
      : input.distanceKm < 0.3
        ? 'Same places'
        : `Near · ${input.distanceKm.toFixed(1)} km`;

  const time =
    input.timeDeltaMinutes <= 5
      ? 'Close to your time'
      : `±${Math.round(input.timeDeltaMinutes)} min`;

  const days =
    input.sharedDays >= input.needDays
      ? 'Same days'
      : `${input.sharedDays}/${input.needDays} days`;

  return [place, time, days];
}

export function formatMatchReason(input: {
  tier: PackageMatch['tier'];
  placeKind: PlaceFit['kind'];
  distanceKm: number;
  timeDeltaMinutes: number;
  sharedDays: number;
  needDays: number;
}): string {
  const tierLabel =
    input.tier === 'great'
      ? 'Great match'
      : input.tier === 'good'
        ? 'Good match'
        : 'Wider search';

  return `${tierLabel} · ${formatMatchFactors(input).join(' · ')}`;
}

type ScoredCandidate = PackageMatch & {
  placeKind: PlaceFit['kind'];
};

/**
 * Match Find-a-ride needs to live packages:
 * - Endpoint OR corridor (along-route) place fit
 * - Soft distance/time scoring with great/good/wider tiers
 * - Direction-aware Going / Coming / Round Trip times
 * - Auto-include wider matches when tight results are scarce
 */
export function matchPackages(
  need: FindARide,
  packages: RidePackage[],
  options?: {
    radiusKm?: number;
    timeToleranceMin?: number;
    ratingsByRiderId?: Record<string, number>;
    /** Prefer at least this many tight matches before hiding wider. */
    minTightBeforeWiden?: number;
  },
): PackageMatch[] {
  const wideRadius = options?.radiusKm ?? WIDE_RADIUS_KM;
  const wideTime = options?.timeToleranceMin ?? WIDE_TIME_MIN;
  const minTight = options?.minTightBeforeWiden ?? MIN_TIGHT_BEFORE_WIDEN;
  const ratings = options?.ratingsByRiderId ?? {};
  const needLeave = clockToMinutes(need.leaveAround);
  const needDays = need.weekdays.length;

  const live = packages.filter(
    (pkg) =>
      pkg.status === 'live' &&
      pkg.seatsLeft > 0 &&
      pkg.endsAt >= Date.now(),
  );

  const priceBaseline =
    live.reduce((sum, p) => sum + p.pricePerWeek, 0) /
      Math.max(1, live.length) || 3000;

  const candidates: ScoredCandidate[] = [];

  for (const pkg of live) {
    const sharedDays = sharedWeekdays(need.weekdays, pkg.weekdays);
    if (sharedDays < 1) continue;

    const place = bestPlaceFit(need, pkg, wideRadius);
    if (!place) continue;

    const timeDelta = bestTimeDeltaMinutes(
      needLeave,
      pkg.tripType,
      pkg.goingTime,
      pkg.comingTime,
    );
    if (timeDelta == null || timeDelta > wideTime) continue;

    const riderRating = ratings[pkg.riderId] ?? 0;
    const tier = matchTier(
      place.distanceKm,
      timeDelta,
      sharedDays,
      needDays,
    );
    const score = softScore({
      sharedDays,
      needDays,
      timeDeltaMinutes: timeDelta,
      distanceKm: place.distanceKm,
      pricePerWeek: pkg.pricePerWeek,
      priceBaseline,
      riderRating,
      seatsLeft: pkg.seatsLeft,
      placeKind: place.kind,
    });

    const factorInput = {
      placeKind: place.kind,
      distanceKm: place.distanceKm,
      timeDeltaMinutes: timeDelta,
      sharedDays,
      needDays,
    };
    candidates.push({
      pkg,
      sharedDays,
      timeDeltaMinutes: timeDelta,
      distanceKm: place.distanceKm,
      riderRating,
      score,
      tier,
      matchKind: place.kind,
      factors: formatMatchFactors(factorInput),
      reason: formatMatchReason({ tier, ...factorInput }),
      placeKind: place.kind,
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.sharedDays !== a.sharedDays) return b.sharedDays - a.sharedDays;
    if (a.timeDeltaMinutes !== b.timeDeltaMinutes) {
      return a.timeDeltaMinutes - b.timeDeltaMinutes;
    }
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return a.pkg.pricePerWeek - b.pkg.pricePerWeek;
  });

  const tight = candidates.filter((c) => c.tier === 'great' || c.tier === 'good');
  const selected =
    tight.length >= minTight
      ? tight
      : candidates;

  return selected.map(({ placeKind: _pk, ...match }) => match);
}
