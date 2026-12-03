import { refuse } from "./refusal";

/** A time of day typed as H:MM or HH:MM, as "HH:MM". Null when blank or not a real time. */
export function parseClockTime(raw: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2])];
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/** A time of day the Florist entered: "HH:MM", or null when blank. Refuses anything else. */
export function clockTime(raw: string): string | null {
  return raw.trim() ? (parseClockTime(raw) ?? refuse("Enter the time like 14:30.")) : null;
}
