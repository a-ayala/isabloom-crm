import { addDays, addMonths, type IsoDate } from "./dates";
import type { MeetingPurpose } from "./meeting";
import type { MoneyInvoice } from "./money";
import { refuse } from "./refusal";
import { isBooked, type Folder } from "./couple";

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

/** A wedding day, a Meeting, a reminder that a check-in or the Final balance is due, or Time off. */
export type EntryKind = "wedding" | "meeting" | "check_in_due" | "final_due" | "off";

export interface CalendarEntry {
  date: IsoDate;
  time?: string;
  kind: EntryKind;
  /** The Couple's names, or Time off's note. */
  title: string;
  coupleId?: string;
  purpose?: MeetingPurpose;
  /** A wedding day pencilled in but not yet booked. */
  tentative?: true;
}

export interface CalendarCouple {
  id: string;
  names: string;
  folder: Folder;
  date: IsoDate | null;
}

export interface CalendarMeeting {
  coupleId: string;
  purpose: MeetingPurpose;
  date: IsoDate;
  time: string | null;
}

/** Days blocked out, such as a holiday. A wedding can still be booked on them. */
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

/** Months before a booked wedding that the Pre-wedding check-in and the Final balance fall. */
export const MONTHS_BEFORE = 1;

export interface CalendarInput {
  couples: readonly CalendarCouple[];
  meetings: readonly CalendarMeeting[];
  invoices: readonly (MoneyInvoice & { coupleId: string })[];
  timeOff?: readonly TimeOff[];
}

/**
 * Everything on the Florist's calendar in a range: wedding days (pencilled in for Prospects,
 * booked for Booked and Done), Meetings, and Time off. A Booked wedding still to come also
 * shows, a month before the day, that its Pre-wedding check-in is due (until one is booked)
 * and that its Final balance is due (until one is invoiced). Enquiring and Lost Couples' days
 * are left out: asking about a date doesn't pencil it in.
 */
export function calendarEntries(input: CalendarInput, range: DateRange): CalendarEntry[] {
  const out: CalendarEntry[] = [];
  const add = (e: CalendarEntry) => e.date >= range.from && e.date <= range.to && out.push(e);
  const titles = new Map(input.couples.map((w) => [w.id, w.names]));

  for (const off of input.timeOff ?? []) {
    for (let d = off.from > range.from ? off.from : range.from; d <= off.to && d <= range.to; d = addDays(d, 1)) {
      add({ date: d, kind: "off", title: off.note || "Time off" });
    }
  }

  for (const w of input.couples) {
    if (!w.date || w.folder === "enquiring" || w.folder === "lost") continue;
    const booked = isBooked(w);
    if (w.folder === "booked") {
      const before = addMonths(w.date, -MONTHS_BEFORE);
      if (!input.meetings.some((m) => m.coupleId === w.id && m.purpose === "check_in")) add({ date: before, kind: "check_in_due", title: w.names, coupleId: w.id });
      if (!input.invoices.some((i) => i.coupleId === w.id && i.kind === "final" && i.status !== "void")) add({ date: before, kind: "final_due", title: w.names, coupleId: w.id });
    }
    add({ date: w.date, kind: "wedding", title: w.names, coupleId: w.id, ...(booked ? {} : { tentative: true as const }) });
  }

  for (const m of input.meetings) {
    const title = titles.get(m.coupleId);
    if (title == null) continue;
    add({ date: m.date, ...(m.time ? { time: m.time } : {}), kind: "meeting", purpose: m.purpose, title, coupleId: m.coupleId });
  }

  return out
    .map((e, i) => ({ e, i }))
    .sort((a, b) => a.e.date.localeCompare(b.e.date) || (a.e.time ?? "").localeCompare(b.e.time ?? "") || a.i - b.i)
    .map(({ e }) => e);
}

/** The calendar for the next `days` days from today, and how many weddings and meetings are in it. */
export function comingUp(input: CalendarInput, today: IsoDate, days: number): { entries: CalendarEntry[]; count: number } {
  const entries = calendarEntries(input, { from: today, to: addDays(today, days - 1) });
  return { entries, count: entries.filter((e) => e.kind === "wedding" || e.kind === "meeting").length };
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
