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

/** One Visit moved off its scheduled date, for example while the Florist is on holiday. */
export interface VisitMove {
  from: IsoDate;
  to: IsoDate;
}

export interface Schedule {
  startDate: IsoDate;
  everyDays: number;
  endDate?: IsoDate | null;
  pauses?: readonly Pause[];
  moves?: readonly VisitMove[];
}

const daysBetween = (a: IsoDate, b: IsoDate) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Whether a date is one the Schedule produces, before skips, pauses and moves. */
export function isScheduled(schedule: Schedule, date: IsoDate): boolean {
  if (date < schedule.startDate || (schedule.endDate && date > schedule.endDate)) return false;
  return daysBetween(schedule.startDate, date) % schedule.everyDays === 0;
}

export const inPause = (date: IsoDate, pauses: readonly Pause[] = []) =>
  pauses.some((p) => date >= p.from && (!p.to || date <= p.to));

/**
 * The Visit dates a Schedule produces within a range (inclusive), in order. Skipped Visits
 * and Visits in a Pause are left out; a moved Visit falls on the date it was moved to.
 */
export function visitDates(
  schedule: Schedule,
  range: DateRange,
  skipped: readonly IsoDate[] = [],
): IsoDate[] {
  const moves = schedule.moves ?? [];
  const movedFrom = new Set(moves.map((m) => m.from));
  const out: IsoDate[] = [];
  const last = schedule.endDate && schedule.endDate < range.to ? schedule.endDate : range.to;
  for (let d = schedule.startDate; d <= last; d = addDays(d, schedule.everyDays)) {
    if (d >= range.from && !skipped.includes(d) && !movedFrom.has(d) && !inPause(d, schedule.pauses)) out.push(d);
  }
  for (const m of moves) {
    if (m.to >= range.from && m.to <= range.to && isScheduled(schedule, m.from) && !skipped.includes(m.from)) out.push(m.to);
  }
  return out.sort();
}

/** Whether a Contract is on hold on a given day. */
export const isPausedOn = (schedule: Pick<Schedule, "pauses">, on: IsoDate) => inPause(on, schedule.pauses);
