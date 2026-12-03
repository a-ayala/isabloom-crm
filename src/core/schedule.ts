import { addDays, type IsoDate } from "./dates";
import { refuse } from "./refusal";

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

/** Visits must be a whole number of days apart, or the Schedule would never move on. */
function checkEvery(everyDays: number) {
  if (!Number.isInteger(everyDays) || everyDays < 1) refuse("A contract's visits must be a whole number of days apart.");
}

/** Refuses a Schedule the Florist can't have meant: one that ends before its first Visit. */
export function checkSchedule(schedule: Pick<Schedule, "startDate" | "everyDays" | "endDate">): void {
  checkEvery(schedule.everyDays);
  if (schedule.endDate && schedule.endDate < schedule.startDate) refuse("The contract can't end before its first visit.");
}

/** Whether a date is one the Schedule produces, before skips, pauses and moves. */
export function isScheduled(schedule: Schedule, date: IsoDate): boolean {
  if (date < schedule.startDate || (schedule.endDate && date > schedule.endDate)) return false;
  return daysBetween(schedule.startDate, date) % schedule.everyDays === 0;
}

const inPause = (date: IsoDate, pauses: readonly Pause[] = []) =>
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
  checkEvery(schedule.everyDays);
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

/**
 * Refuses moving the Visit scheduled on `from` to `to` (or back to `from` when `to` is null)
 * if that would put two Visits on one day, or a Visit inside a Pause.
 */
export function checkVisitMove(schedule: Schedule, skipped: readonly IsoDate[], from: IsoDate, to: IsoDate | null): void {
  if (!isScheduled(schedule, from)) refuse("That isn't a scheduled visit.");
  const target = to ?? from;
  if (target !== from && inPause(target, schedule.pauses)) refuse("That day is in a pause.");
  const others = (schedule.moves ?? []).filter((m) => m.from !== from);
  const onTarget = visitDates({ ...schedule, pauses: [], moves: others }, { from: target, to: target }, skipped).length;
  // The Visit itself is on its scheduled date until it moves, so it doesn't count against putting it back.
  const own = target === from && !skipped.includes(from) ? 1 : 0;
  if (onTarget > own) refuse("There's already a visit on that day.");
}

/** Refuses skipping a date that is not a Visit, or a Visit in a Pause. A skipped Visit can always come back. */
export function checkVisitSkip(schedule: Schedule, skipped: readonly IsoDate[], date: IsoDate): void {
  if (skipped.includes(date)) return;
  if (!isScheduled(schedule, date)) refuse("That isn't a scheduled visit.");
  if (inPause(date, schedule.pauses)) refuse("That visit is in a pause.");
}

/** One Visit as the Contract's Visits panel shows it. */
export interface ContractVisit {
  date: IsoDate;
  state: "done" | "upcoming" | "skipped" | "paused";
  /** The scheduled date a moved Visit came from. Tapping it puts it back. */
  movedFrom?: IsoDate;
  canSkip: boolean;
  canMove: boolean;
}

/** How many Visits the panel shows, and how many of them are before today. */
const SHOWN = 9;
const SHOWN_BEFORE = 3;

/**
 * The Visits a Contract's page shows: the last few before today and the next ones (or the
 * last ones of a Contract that has ended), each with its state and what can be done to it.
 * Skipped Visits and Visits in a Pause are shown, so the Florist can see them.
 */
export function contractVisits(schedule: Schedule, skipped: readonly IsoDate[], today: IsoDate): ContractVisit[] {
  const from = schedule.startDate > today ? schedule.startDate : today;
  const all = visitDates({ ...schedule, pauses: [] }, { from: schedule.startDate, to: addDays(from, 120) });
  const next = all.findIndex((d) => d >= today);
  const at = next === -1 ? all.length : next;
  const start = Math.max(0, Math.min(at - SHOWN_BEFORE, all.length - SHOWN));
  const movedFrom = new Map((schedule.moves ?? []).map((m) => [m.to, m.from]));
  return all.slice(start, start + SHOWN).map((date): ContractVisit => {
    const when = date < today ? "done" : "upcoming";
    const moved = movedFrom.get(date);
    if (moved) return { date, state: when, movedFrom: moved, canSkip: false, canMove: false };
    if (skipped.includes(date)) return { date, state: "skipped", canSkip: true, canMove: false };
    if (inPause(date, schedule.pauses)) return { date, state: "paused", canSkip: false, canMove: date >= today };
    return { date, state: when, canSkip: true, canMove: date >= today };
  });
}
