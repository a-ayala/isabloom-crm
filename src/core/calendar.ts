import { addDays, addMonths, type IsoDate } from "./dates";
import { KINDS, type JobType, type WorkKind } from "./kinds";
import { isBooked, isLost, type LostReason } from "./pipeline";
import { refuse } from "./refusal";
import { visitDates, type DateRange, type Pause, type VisitMove } from "./schedule";

export type EntryKind = WorkKind | "consultation" | "checkin" | "buy" | "off";

export interface CalendarEntry {
  date: IsoDate;
  time?: string;
  kind: EntryKind;
  title: string;
  /** The Job or Contract it belongs to, if any. */
  jobId: string | null;
  contractId?: string;
  /** A Wedding or Event day that is pencilled in but not yet booked. */
  tentative?: true;
}

export interface CalendarJob {
  id: string;
  type: JobType;
  title: string;
  venue?: string | null;
  stage: string | null;
  lostReason?: LostReason | null;
  date?: IsoDate | null;
}

export interface CalendarContract {
  id: string;
  title: string;
  venue?: string | null;
  stage: string | null;
  lostReason?: LostReason | null;
  startDate: IsoDate | null;
  endDate?: IsoDate | null;
  everyDays: number | null;
  skipped?: readonly IsoDate[];
  pauses?: readonly Pause[];
  moves?: readonly VisitMove[];
}

/** Days blocked out, such as a holiday. Work can still be booked on them. */
export interface TimeOff {
  id?: string;
  from: IsoDate;
  to: IsoDate;
  note?: string | null;
}

/** Refuses Time off that ends before it starts. */
export function checkTimeOff(t: { from: IsoDate; to: IsoDate }): void {
  if (t.to < t.from) refuse("Time off must end on or after its first day.");
}

export interface CalendarConsultation {
  jobId: string | null;
  contractId?: string | null;
  date: IsoDate | null;
  time?: string | null;
  title: string;
}

/** Months before a booked Wedding that the Pre-wedding check-in falls. */
export const CHECKIN_MONTHS_BEFORE = 1;

/**
 * Everything on the Florist's calendar in a range: Weddings, Events, One-off orders (a Contract's
 * own Jobs among them), active Contracts' Visits, Consultations, Pre-wedding check-ins, and the Buy-list day
 * before each piece of booked work. A Wedding or Event that is not booked yet still shows
 * on its day, marked tentative, so the date can be held. Time off shows on each day it covers,
 * beside any work booked then.
 */
export function calendarEntries(
  input: { jobs: readonly CalendarJob[]; contracts: readonly CalendarContract[]; consultations: readonly CalendarConsultation[]; timeOff?: readonly TimeOff[] },
  range: DateRange,
): CalendarEntry[] {
  const out: CalendarEntry[] = [];
  const inRange = (d: IsoDate) => d >= range.from && d <= range.to;
  const add = (e: CalendarEntry) => inRange(e.date) && out.push(e);

  for (const off of input.timeOff ?? []) {
    for (let d = off.from > range.from ? off.from : range.from; d <= off.to && d <= range.to; d = addDays(d, 1)) {
      add({ date: d, kind: "off", title: off.note || "Time off", jobId: null });
    }
  }

  for (const k of input.contracts) {
    if (k.lostReason != null || k.stage !== "Active" || !k.startDate || !k.everyDays) continue;
    const where = k.venue || k.title;
    const lead = KINDS.contract.buyLeadDays ?? 0;
    const visits = visitDates(
      { startDate: k.startDate, everyDays: k.everyDays, endDate: k.endDate ?? null, pauses: k.pauses ?? [], moves: k.moves ?? [] },
      { from: range.from, to: addDays(range.to, lead) },
      k.skipped ?? [],
    );
    for (const d of visits) {
      add({ date: d, kind: "contract", title: `${where} visit`, jobId: null, contractId: k.id });
      if (lead) add({ date: addDays(d, -lead), kind: "buy", title: `Order flowers: ${where}`, jobId: null, contractId: k.id });
    }
  }

  for (const j of input.jobs) {
    if (isLost(j) || !j.date) continue;
    const booked = isBooked(j);
    add({ date: j.date, kind: j.type, title: j.title, jobId: j.id, ...(booked ? {} : { tentative: true as const }) });
    if (!booked) continue;
    if (j.type === "wedding") {
      add({ date: addMonths(j.date, -CHECKIN_MONTHS_BEFORE), kind: "checkin", title: `Pre-wedding check-in: ${j.title}`, jobId: j.id });
    }
    const lead = KINDS[j.type].buyLeadDays;
    if (lead) add({ date: addDays(j.date, -lead), kind: "buy", title: `Order flowers: ${j.title}`, jobId: j.id });
  }

  for (const c of input.consultations) {
    if (!c.date) continue;
    add({ date: c.date, ...(c.time ? { time: c.time } : {}), kind: "consultation", title: c.title, jobId: c.jobId, ...(c.contractId ? { contractId: c.contractId } : {}) });
  }

  return out
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.date.localeCompare(b.e.date) || (a.e.time ?? "").localeCompare(b.e.time ?? "") || a.i - b.i)
    .map(({ e }) => e);
}

/** The calendar for the next `days` days from today, and how much work is in it (flower-ordering days aside). */
export function comingUp(
  input: { jobs: readonly CalendarJob[]; contracts: readonly CalendarContract[]; consultations: readonly CalendarConsultation[]; timeOff?: readonly TimeOff[] },
  today: IsoDate,
  days: number,
): { entries: CalendarEntry[]; count: number } {
  const entries = calendarEntries(input, { from: today, to: addDays(today, days - 1) });
  return { entries, count: entries.filter((e) => e.kind !== "buy" && e.kind !== "off").length };
}

/** A month as YYYY-MM, with the month number checked. */
const isMonth = (ym: string | null): ym is string => !!ym && /^\d{4}-(0[1-9]|1[0-2])$/.test(ym);

/**
 * The calendar page's month: six Monday-first weeks of days covering it, and the months either
 * side. A missing or made-up month gives today's.
 */
export function monthGrid(requested: string | null, today: IsoDate): { month: string; days: IsoDate[]; prev: string; next: string } {
  const month = isMonth(requested) ? requested : today.slice(0, 7);
  const first = `${month}-01`;
  const mondayFirst = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const start = addDays(first, -mondayFirst);
  return {
    month,
    days: Array.from({ length: 42 }, (_, i) => addDays(start, i)),
    prev: addMonths(first, -1).slice(0, 7),
    next: addMonths(first, 1).slice(0, 7),
  };
}
