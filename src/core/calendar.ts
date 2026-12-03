import type { ConsultationMode } from "./consultation";
import { addDays, addMonths, type IsoDate } from "./dates";
import { isBooked, isLost, type JobType, type LostReason } from "./pipeline";
import { visitDates, type DateRange, type Pause, type VisitMove } from "./schedule";

export type EntryKind = JobType | "consultation" | "checkin" | "buy";

export interface CalendarEntry {
  date: IsoDate;
  time?: string;
  kind: EntryKind;
  title: string;
  jobId: string | null;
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
  startDate?: IsoDate | null;
  endDate?: IsoDate | null;
  everyDays?: number | null;
  skipped?: readonly IsoDate[];
  pauses?: readonly Pause[];
  moves?: readonly VisitMove[];
}

export interface CalendarConsultation {
  jobId: string | null;
  /** A Consultation held over email has no slot in the calendar, whatever its date. */
  mode: ConsultationMode;
  date: IsoDate | null;
  time?: string | null;
  title: string;
}

/** Days before a Job that the Buy list falls due. */
const BUY_LEAD_DAYS: Partial<Record<JobType, number>> = { wedding: 3, event: 1, contract: 1 };

/** Months before a booked Wedding that the Pre-wedding check-in falls. */
export const CHECKIN_MONTHS_BEFORE = 1;

/**
 * Everything on the Florist's calendar in a range: Weddings, Events, One-off orders,
 * active Contract Visits, Consultations, Pre-wedding check-ins, and the Buy-list day
 * before each piece of booked work. A Wedding or Event that is not booked yet still shows
 * on its day, marked tentative, so the date can be held.
 */
export function calendarEntries(
  input: { jobs: readonly CalendarJob[]; consultations: readonly CalendarConsultation[] },
  range: DateRange,
): CalendarEntry[] {
  const out: CalendarEntry[] = [];
  const inRange = (d: IsoDate) => d >= range.from && d <= range.to;
  const add = (e: CalendarEntry) => inRange(e.date) && out.push(e);

  for (const j of input.jobs) {
    if (isLost(j)) continue;
    const where = j.venue || j.title;
    if (j.type === "contract") {
      if (j.stage !== "Active" || !j.startDate || !j.everyDays) continue;
      const lead = BUY_LEAD_DAYS.contract ?? 1;
      const visits = visitDates(
        { startDate: j.startDate, everyDays: j.everyDays, endDate: j.endDate ?? null, pauses: j.pauses ?? [], moves: j.moves ?? [] },
        { from: range.from, to: addDays(range.to, lead) },
        j.skipped ?? [],
      );
      for (const d of visits) {
        add({ date: d, kind: "contract", title: `${where} visit`, jobId: j.id });
        add({ date: addDays(d, -lead), kind: "buy", title: `Order flowers: ${where}`, jobId: j.id });
      }
      continue;
    }
    if (!j.date) continue;
    const booked = isBooked(j);
    add({ date: j.date, kind: j.type, title: j.title, jobId: j.id, ...(booked ? {} : { tentative: true as const }) });
    if (!booked) continue;
    if (j.type === "wedding") {
      add({ date: addMonths(j.date, -CHECKIN_MONTHS_BEFORE), kind: "checkin", title: `Pre-wedding check-in: ${j.title}`, jobId: j.id });
    }
    const lead = BUY_LEAD_DAYS[j.type];
    if (lead) add({ date: addDays(j.date, -lead), kind: "buy", title: `Order flowers: ${j.title}`, jobId: j.id });
  }

  for (const c of input.consultations) {
    if (c.mode === "email" || !c.date) continue;
    add({ date: c.date, ...(c.time ? { time: c.time } : {}), kind: "consultation", title: c.title, jobId: c.jobId });
  }

  return out
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.date.localeCompare(b.e.date) || (a.e.time ?? "").localeCompare(b.e.time ?? "") || a.i - b.i)
    .map(({ e }) => e);
}

/** The calendar for the next `days` days from today, and how much work is in it (flower-ordering days aside). */
export function comingUp(
  input: { jobs: readonly CalendarJob[]; consultations: readonly CalendarConsultation[] },
  today: IsoDate,
  days: number,
): { entries: CalendarEntry[]; count: number } {
  const entries = calendarEntries(input, { from: today, to: addDays(today, days - 1) });
  return { entries, count: entries.filter((e) => e.kind !== "buy").length };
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
