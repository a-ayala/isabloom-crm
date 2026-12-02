import { addDays, type IsoDate } from "./dates";
import type { JobType } from "./pipeline";
import { visitDates, type DateRange } from "./schedule";

export type EntryKind = JobType | "consultation" | "buy";

export interface CalendarEntry {
  date: IsoDate;
  time?: string;
  kind: EntryKind;
  title: string;
  jobId: string | null;
}

export interface CalendarJob {
  id: string;
  type: JobType;
  title: string;
  venue?: string | null;
  stage: string | null;
  date?: IsoDate | null;
  startDate?: IsoDate | null;
  endDate?: IsoDate | null;
  everyDays?: number | null;
  skipped?: readonly IsoDate[];
}

export interface CalendarConsultation {
  jobId: string | null;
  date: IsoDate;
  time?: string | null;
  title: string;
}

/** Days before a Job that the Buy list falls due. */
const BUY_LEAD_DAYS: Partial<Record<JobType, number>> = { wedding: 3, event: 1, contract: 1 };

/**
 * Everything on the Florist's calendar in a range: Weddings, Events, One-off orders,
 * active Contract Visits, Consultations, and the Buy-list day before each piece of work.
 */
export function calendarEntries(
  input: { jobs: readonly CalendarJob[]; consultations: readonly CalendarConsultation[] },
  range: DateRange,
): CalendarEntry[] {
  const out: CalendarEntry[] = [];
  const inRange = (d: IsoDate) => d >= range.from && d <= range.to;
  const add = (e: CalendarEntry) => inRange(e.date) && out.push(e);

  for (const j of input.jobs) {
    const where = j.venue || j.title;
    if (j.type === "contract") {
      if (j.stage !== "Active" || !j.startDate || !j.everyDays) continue;
      const lead = BUY_LEAD_DAYS.contract ?? 1;
      const visits = visitDates(
        { startDate: j.startDate, everyDays: j.everyDays, endDate: j.endDate ?? null },
        { from: range.from, to: addDays(range.to, lead) },
        j.skipped ?? [],
      );
      for (const d of visits) {
        add({ date: d, kind: "contract", title: `${where} visit`, jobId: j.id });
        add({ date: addDays(d, -lead), kind: "buy", title: `Order flowers: ${where}`, jobId: j.id });
      }
      continue;
    }
    if (!j.date || j.stage === "Lost") continue;
    add({ date: j.date, kind: j.type, title: j.title, jobId: j.id });
    const lead = BUY_LEAD_DAYS[j.type];
    const committed = j.type === "event" || (j.type === "wedding" && j.stage === "Deposit taken & booked");
    if (lead && committed) add({ date: addDays(j.date, -lead), kind: "buy", title: `Order flowers: ${j.title}`, jobId: j.id });
  }

  for (const c of input.consultations) {
    add({ date: c.date, ...(c.time ? { time: c.time } : {}), kind: "consultation", title: c.title, jobId: c.jobId });
  }

  return out
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.date.localeCompare(b.e.date) || (a.e.time ?? "").localeCompare(b.e.time ?? "") || a.i - b.i)
    .map(({ e }) => e);
}
