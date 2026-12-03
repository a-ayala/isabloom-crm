import { parseClockTime } from "./consultation";
import { refuse } from "./refusal";

/**
 * The times on a Day plan, as the Florist entered them: delivery, set-up from and until, and
 * breakdown or collection. Each is a time of day (HH:MM) or blank.
 */
export function dayPlanTimes(input: { delivery: string; setupFrom: string; setupUntil: string; breakdown: string }) {
  const time = (raw: string) => (raw.trim() ? (parseClockTime(raw) ?? refuse("Enter times like 14:30.")) : null);
  const times = {
    deliveryTime: time(input.delivery),
    setupTime: time(input.setupFrom),
    setupUntil: time(input.setupUntil),
    breakdownTime: time(input.breakdown),
  };
  if (times.setupTime && times.setupUntil && times.setupUntil <= times.setupTime) refuse("Set-up must finish after it starts.");
  return times;
}
