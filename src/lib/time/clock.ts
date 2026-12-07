import type { ClockTime } from '@/types/ride';

/** Parse HH:mm into a Date on a fixed day (for native pickers). */
export function clockToDate(time: string, base = new Date()): Date {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  const next = new Date(base);
  next.setSeconds(0, 0);
  if (!match) {
    next.setHours(8, 30, 0, 0);
    return next;
  }
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  next.setHours(hours, minutes, 0, 0);
  return next;
}

/** Format a Date as HH:mm ClockTime. */
export function dateToClock(date: Date): ClockTime {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export const MORNING_TIME_PRESETS: ClockTime[] = [
  '07:00',
  '07:30',
  '08:00',
  '08:30',
  '09:00',
  '09:30',
];

export const EVENING_TIME_PRESETS: ClockTime[] = [
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
];
