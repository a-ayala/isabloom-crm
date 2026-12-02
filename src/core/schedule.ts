import { addDays, type IsoDate } from "./dates";

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

/** A stretch of time a Contract is on hold. No `to` means paused until further notice. */
export interface Pause {
  from: IsoDate;
  to?: IsoDate | null;
}

export interface Schedule {
  startDate: IsoDate;
  everyDays: number;
  endDate?: IsoDate | null;
  pauses?: readonly Pause[];
}

export const inPause = (date: IsoDate, pauses: readonly Pause[] = []) =>
  pauses.some((p) => date >= p.from && (!p.to || date <= p.to));

/**
 * The Visit dates a Schedule produces within a range (inclusive), without skipped Visits
 * or Visits that fall in a Pause.
 */
export function visitDates(
  schedule: Schedule,
  range: DateRange,
  skipped: readonly IsoDate[] = [],
): IsoDate[] {
  const out: IsoDate[] = [];
  const last = schedule.endDate && schedule.endDate < range.to ? schedule.endDate : range.to;
  for (let d = schedule.startDate; d <= last; d = addDays(d, schedule.everyDays)) {
    if (d >= range.from && !skipped.includes(d) && !inPause(d, schedule.pauses)) out.push(d);
  }
  return out;
}

/** Whether a Contract is on hold on a given day. */
export const isPausedOn = (schedule: Pick<Schedule, "pauses">, on: IsoDate) => inPause(on, schedule.pauses);
