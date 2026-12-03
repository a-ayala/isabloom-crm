import { parseClockTime } from "./consultation";
import { refuse } from "./refusal";

/**
 * The delivery and arrival time on a Job's day, as the Florist entered it: a time of day
 * (HH:MM) or blank. It is the one time the day needs; collection is always the next day.
 */
export function deliveryTime(raw: string): string | null {
  return raw.trim() ? (parseClockTime(raw) ?? refuse("Enter the time like 14:30.")) : null;
}
