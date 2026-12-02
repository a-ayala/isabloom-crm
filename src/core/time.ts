/** A time of day as HH:MM, 24-hour. */
export type ClockTime = string;

/** An arrival time, exact or rough ("about 10:00"). */
export interface ArrivalTime {
  time?: ClockTime | null;
  timeRough?: boolean | null;
}

/** "09:30" when valid, otherwise null. Accepts "9:30" and "0930". */
export function parseClockTime(raw: string): ClockTime | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/** "10:00", "about 10:00", or null when there is no time. */
export function arrivalLabel(a: ArrivalTime): string | null {
  if (!a.time) return null;
  return a.timeRough ? `about ${a.time}` : a.time;
}
