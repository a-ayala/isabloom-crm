import { revenue, coupleValue, withoutArchived } from "@/core";
import type { Row, Store } from "./store";

export type Venue = Row<"venues">;
export type CoupleRow = Row<"couples">;
/** A Couple as pages see it: its Venue's name, and its Value (the Proposal total today). */
export type Couple = CoupleRow & { venue: string | null; valuePence: number | null };
export type Meeting = Row<"meetings">;
export type Proposal = Row<"proposals">;
export type Invoice = Row<"invoices">;
export type TimeOffRow = Row<"timeOff">;

/** Rows in order of a column, blanks first (as SQLite sorts them). */
const by =
  <T>(key: keyof T, dir: 1 | -1 = 1) =>
  (a: T, b: T) => {
    const x = a[key] as unknown as string | null;
    const y = b[key] as unknown as string | null;
    if (x === y) return 0;
    if (x == null) return -dir;
    if (y == null) return dir;
    return (x < y ? -1 : 1) * dir;
  };

/**
 * The whole book. The business is small, so pages load it in one go and compute from it.
 * Archived Couples, and everything that belongs to them, are left out (see `withoutArchived`);
 * `archived` lists them for the Archive page to restore.
 */
export async function loadBook(store: Store) {
  const r = await store.load(["venues", "couples", "meetings", "proposals", "invoices", "timeOff"]);
  const venues = r.venues.sort(by("name"));
  const venueOf = (id: string | null) => (id ? (venues.find((v) => v.id === id)?.name ?? null) : null);
  const couples: Couple[] = r.couples.sort(by("date")).map((w) => ({
    ...w,
    venue: venueOf(w.venueId),
    valuePence: coupleValue(r.proposals.find((p) => p.coupleId === w.id)),
  }));
  const kept = withoutArchived({
    couples,
    invoices: r.invoices.sort(by("createdAt", -1)),
    meetings: r.meetings.sort(by("date")),
    proposals: r.proposals,
  });
  return {
    ...kept,
    venues,
    timeOff: r.timeOff.sort(by("from")),
  };
}
export type Book = Awaited<ReturnType<typeof loadBook>>;

export const revenueOf = (book: Book, coupleId: string) => revenue(book.invoices.filter((i) => i.coupleId === coupleId));

/** The book as the calendar and dashboard read it. */
export const calendarInput = (book: Book) => ({ couples: book.couples, meetings: book.meetings, invoices: book.invoices, timeOff: book.timeOff });
