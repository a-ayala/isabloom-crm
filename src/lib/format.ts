import { weddingState, type EntryKind, type Folder, type InvoiceKind, type InvoiceState, type IsoDate, type LostReason, type MeetingFormat, type MeetingPurpose, type Source, type Stage } from "@/core";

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

export const STAGE_LABEL: Record<Stage, string> = {
  enquiry: "Enquiry",
  consultation: "Consultation",
  proposal: "Proposal",
  booked: "Booked",
  done: "Done",
};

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

export const KIND_LABEL: Record<EntryKind, string> = {
  wedding: "Wedding",
  meeting: "Meeting",
  check_in_due: "Check-in due",
  final_due: "Final balance due",
  off: "Time off",
};
export const KIND_DOT: Record<EntryKind, string> = {
  wedding: "bg-entry-wedding",
  meeting: "bg-entry-meeting",
  check_in_due: "bg-entry-wedding/50",
  final_due: "bg-entry-money",
  off: "bg-muted-foreground/40",
};

/** A Wedding's Stage in a line, or where and why it was lost. */
export function stageText(w: { stage: Stage; lostOn: IsoDate | null; lostReason: LostReason | null }) {
  const s = weddingState(w);
  if (s.kind === "stage") return STAGE_LABEL[s.stage];
  return `Lost at ${STAGE_LABEL[s.stage]}${s.reason ? ` (${LOST_REASON_LABEL[s.reason].toLowerCase()})` : ""}`;
}

/** A Wedding's date, or its rough date in words, or a dash. */
export const weddingDate = (w: { date: IsoDate | null; roughDate: string | null }) => (w.date ? longDate(w.date) : w.roughDate || "—");

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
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
};

/** The Folders' names on the Studio: Verity's own words for where the work is (ADR 0008). */
export const FOLDER_LABEL: Record<Folder, string> = {
  enquiry: "Enquiries",
  consultation: "Consultations",
  proposal: "Proposals",
  booked: "Booked",
  done: "Done",
};

/** One line under a Folder's name when it is open. */
export const FOLDER_BLURB: Record<Folder, string> = {
  enquiry: "People who have asked about a wedding, newest first. Move one to Consultations when it's worth pursuing.",
  consultation: "Weddings you're talking through, before a proposal goes out.",
  proposal: "Weddings with a proposal out, waiting on a yes.",
  booked: "Weddings with the date booked, soonest first.",
  done: "Weddings that have happened, most recent first.",
};
