import { addDays, type IsoDate } from "./dates";

export interface Schedule {
  startDate: IsoDate;
  everyDays: number;
  endDate?: IsoDate | null;
}

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

/** The Visit dates a Schedule produces within a range (inclusive), without skipped Visits. */
export function visitDates(
  schedule: Schedule,
  range: DateRange,
  skipped: readonly IsoDate[] = [],
): IsoDate[] {
  const out: IsoDate[] = [];
  const last = schedule.endDate && schedule.endDate < range.to ? schedule.endDate : range.to;
  for (let d = schedule.startDate; d <= last; d = addDays(d, schedule.everyDays)) {
    if (d >= range.from && !skipped.includes(d)) out.push(d);
  }
  return out;
}
