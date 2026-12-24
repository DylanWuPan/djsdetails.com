// Scheduling logic shared by the browser (to show slots) and the server (to re-check them).

export const TIME_ZONE = "America/New_York";
export const SLOT_STEP_MIN = 30; // start times offered every 30 minutes
export const LEAD_TIME_HOURS = 12; // no bookings sooner than this
export const BOOKING_HORIZON_DAYS = 30; // how far ahead clients can book
export const DAILY_CAPACITY = 2; // units per day: one full detail, or two interiors/exteriors

export interface Interval {
  start: number; // epoch ms
  end: number;
}

export interface Availability {
  configured: boolean;
  windows: Interval[];
  busy: Interval[];
  /** Units already booked per day ("YYYY-MM-DD"). */
  booked: Record<string, number>;
}

const MIN = 60_000;

/**
 * Bookable start times: inside an availability window, past the lead time, clear of busy blocks,
 * and on a day with room left for this service's units.
 */
export function computeSlots(
  { windows, busy, booked }: Pick<Availability, "windows" | "busy" | "booked">,
  service: { minutes: number; units: number },
  now = Date.now(),
): number[] {
  const { minutes } = service;
  const step = SLOT_STEP_MIN * MIN;
  const length = minutes * MIN;
  const earliest = now + LEAD_TIME_HOURS * 60 * MIN;
  const slots = new Set<number>();

  for (const w of windows) {
    for (let t = Math.ceil(w.start / step) * step; t + length <= w.end; t += step) {
      if (t < earliest || (booked[dayKey(t)] ?? 0) + service.units > DAILY_CAPACITY) continue;
      if (!busy.some((b) => b.start < t + length && b.end > t)) slots.add(t);
    }
  }
  return [...slots].sort((a, b) => a - b);
}

const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" of a timestamp in the business time zone. */
export const dayKey = (t: number) => dayKeyFmt.format(t);

export function groupByDay(slots: number[]): Map<string, number[]> {
  const days = new Map<string, number[]>();
  for (const t of slots) {
    const k = dayKey(t);
    days.set(k, [...(days.get(k) ?? []), t]);
  }
  return days;
}

export const formatTime = (t: number) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(t);

export const formatDateTime = (t: number) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(t);

/** Epoch ms for a wall-clock time in the business time zone (handles daylight saving). */
export function zonedTime(year: number, month: number, day: number, hour = 0, minute = 0): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(guess)
      .map((p) => [p.type, Number(p.value)]),
  );
  const asZoned = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return guess - (asZoned - guess);
}
