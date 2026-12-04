import type { CalendarKind, Folder, InvoiceKind, InvoiceState, InvoiceType, IsoDate, LostReason, MeetingFormat, MeetingPurpose, EntryKind, Source } from "@/core";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbpWhole = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

/** Pence to "£1,234.50" (or "£1,235" when whole is true). */
export const money = (pence: number | null | undefined, whole = false) =>
  (whole ? gbpWhole : gbp).format((pence ?? 0) / 100);

/** Today's date in the business's time zone. */
export const today = (): IsoDate =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

const asDate = (d: IsoDate) => new Date(`${d}T12:00:00Z`);
export const longDate = (d: IsoDate | null | undefined) =>
  d ? asDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "—";
export const shortDate = (d: IsoDate) =>
  asDate(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const monthLabel = (ym: string) =>
  asDate(`${ym}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const weekday = (d: IsoDate) => asDate(d).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

export const LOST_REASON_LABEL: Record<LostReason, string> = {
  another_florist: "Went with another florist",
  over_budget: "Over budget",
  no_reply: "No reply",
  date_not_available: "Date not available",
  wedding_cancelled: "Wedding cancelled",
  other: "Other",
};

export const SOURCE_LABEL: Record<Source, string> = {
  website: "Website form",
  instagram: "Instagram",
  email: "Email",
  referral: "Referral",
  other: "Other",
};

export const PURPOSE_LABEL: Record<MeetingPurpose, string> = {
  initial_consultation: "Initial consultation",
  follow_up: "Follow-up",
  check_in: "Pre-wedding check-in",
};

export const FORMAT_LABEL: Record<MeetingFormat, string> = { call: "Call", venue: "At the venue" };

export const KIND_LABEL: Record<CalendarKind, string> = {
  wedding: "Wedding",
  meeting: "Meeting",
  final_due: "Final balance due",
  off: "Time off",
};
export const KIND_DOT: Record<CalendarKind, string> = {
  wedding: "bg-calendar-wedding",
  meeting: "bg-calendar-meeting",
  final_due: "bg-calendar-money",
  off: "bg-muted-foreground/40",
};

/** A Couple's wedding date, or its rough date in words, or a dash. */
export const weddingDate = (w: { date: IsoDate | null; roughDate: string | null }) => (w.date ? longDate(w.date) : w.roughDate || "—");

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
  deposit_paid: "Deposit paid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
};

/** A Proposal section's price line: its price, "No price", or a prompt to choose an option. */
export const sectionPriceLabel = (price: number | null) => (price == null ? "Choose an option" : price ? money(price) : "No price");

export const INVOICE_KIND_LABEL: Record<InvoiceKind, string> = {
  deposit: "Deposit",
  final: "Final balance",
  extra: "Extra",
  wedding: "Wedding invoice",
};

/** The two types of Invoice she chooses between. */
export const INVOICE_TYPE_LABEL: Record<InvoiceType, string> = {
  wedding: "Wedding invoice",
  stripe: "Stripe",
};

/** The Folders' names: the drawers of Verity's filing cabinet (ADR 0009). */
export const FOLDER_LABEL: Record<Folder, string> = {
  enquiries: "Enquiries",
  prospect: "Prospect",
  booked: "Booked",
  done: "Done",
  lost: "Lost",
};

/** One line under a Folder's name when it is open. */
export const FOLDER_BLURB: Record<Folder, string> = {
  enquiries: "Couples who have got in touch, newest first. There may not be much on file yet.",
  prospect: "Couples who are keen, soonest wedding first.",
  booked: "Couples with the date booked, soonest first.",
  done: "Weddings that have happened, most recent first.",
  lost: "Couples who didn't go ahead, most recent first.",
};

/** What each kind of Entry is called. */
export const ENTRY_LABEL: Record<EntryKind, string> = {
  enquiry: "Enquiry",
  note: "Note",
  proposal: "Proposal",
  invoice: "Invoice",
  day: "Day sheet",
  link: "Link",
};

/** A kind of Entry when there may be more than one, as the binder's filter names it. */
export const ENTRY_PLURAL: Record<EntryKind, string> = {
  enquiry: "Enquiry",
  note: "Notes",
  proposal: "Proposal",
  invoice: "Invoices",
  day: "Day sheet",
  link: "Links",
};

/** A moment as she reads it, in UK time: "4 Dec, 13:05". */
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
