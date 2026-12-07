import type { PackageLength, TripType, Weekday } from '@/types/ride';

export const WEEKDAY_OPTIONS: { id: Weekday; label: string; short: string }[] =
  [
    { id: 'mon', label: 'Monday', short: 'Mon' },
    { id: 'tue', label: 'Tuesday', short: 'Tue' },
    { id: 'wed', label: 'Wednesday', short: 'Wed' },
    { id: 'thu', label: 'Thursday', short: 'Thu' },
    { id: 'fri', label: 'Friday', short: 'Fri' },
    { id: 'sat', label: 'Saturday', short: 'Sat' },
    { id: 'sun', label: 'Sunday', short: 'Sun' },
  ];

export function packageLengthLabel(length: PackageLength): string {
  switch (length) {
    case 'weekly':
      return 'Weekly Package';
    case 'days_15':
      return '15-day Package';
    case 'monthly':
      return 'Monthly Package';
  }
}

/** Shorter chip label for dense list cards. */
export function packageLengthShortLabel(length: PackageLength): string {
  switch (length) {
    case 'weekly':
      return 'Weekly';
    case 'days_15':
      return '15-day';
    case 'monthly':
      return 'Monthly';
  }
}

export function packageStatusLabel(
  status: 'draft' | 'live' | 'paused' | 'ended',
  endedByTime = false,
): string {
  if (endedByTime && status === 'live') return 'Ended';
  switch (status) {
    case 'live':
      return 'Live';
    case 'paused':
      return 'Paused';
    case 'ended':
      return 'Ended';
    case 'draft':
      return 'Draft';
  }
}

export function seatsLeftLabel(seatsLeft: number, seats: number): string {
  if (seatsLeft <= 0) return 'Full';
  if (seatsLeft === seats) {
    return seats === 1 ? '1 seat open' : `${seats} seats open`;
  }
  return seatsLeft === 1 ? '1 seat left' : `${seatsLeft} seats left`;
}

export function tripTypeLabel(tripType: TripType): string {
  switch (tripType) {
    case 'going':
      return 'Going';
    case 'coming':
      return 'Coming';
    case 'round_trip':
      return 'Round Trip';
  }
}

export function formatClockDisplay(time?: string): string {
  if (!time) return '';
  const [hRaw, mRaw] = time.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatScheduleLine(input: {
  tripType: TripType;
  goingTime?: string;
  comingTime?: string;
}): string {
  const going = input.goingTime
    ? `Starting ${formatClockDisplay(input.goingTime)}`
    : null;
  const coming = input.comingTime
    ? `Returning ${formatClockDisplay(input.comingTime)}`
    : null;

  if (input.tripType === 'round_trip') {
    return [going, coming].filter(Boolean).join(' • ');
  }
  if (input.tripType === 'coming') return coming ?? going ?? '';
  return going ?? coming ?? '';
}

export function formatWeekdays(days: Weekday[]): string {
  if (days.length === 0) return 'No days selected';
  const order = WEEKDAY_OPTIONS.map((d) => d.id);
  const sorted = [...days].sort(
    (a, b) => order.indexOf(a) - order.indexOf(b),
  );
  const shorts = sorted.map(
    (id) => WEEKDAY_OPTIONS.find((d) => d.id === id)?.short ?? id,
  );
  return `${shorts.join(' ')} · ${sorted.length} day${sorted.length === 1 ? '' : 's'}/week`;
}

export function formatPricePerWeek(amount: number, currency = '৳'): string {
  return `${currency}${amount.toLocaleString('en-BD')} / week`;
}

export function packageEndsAt(
  startsAt: number,
  length: PackageLength,
): number {
  const dayMs = 24 * 60 * 60 * 1000;
  switch (length) {
    case 'weekly':
      return startsAt + 7 * dayMs;
    case 'days_15':
      return startsAt + 15 * dayMs;
    case 'monthly':
      return startsAt + 30 * dayMs;
  }
}

export function shortPlaceLabel(place: { name: string; subtitle?: string }) {
  const raw = place.name || place.subtitle || 'Place';
  // Prefer first segment before comma for card-friendly area names.
  return raw.split(',')[0]?.trim() || raw;
}
