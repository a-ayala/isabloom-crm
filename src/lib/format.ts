import { jobState, LOST_REASONS, type EntryKind, type InvoiceState, type IsoDate, type LostReason, type ProposalStatus, type QuoteStatus, type WorkKind } from "@/core";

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

export const TYPE_LABEL: Record<WorkKind, string> = {
  wedding: "Wedding",
  contract: "Contract",
  event: "Event",
  order: "One-off order",
};
export const TYPE_PLURAL: Record<WorkKind, string> = {
  wedding: "Weddings",
  contract: "Contracts",
  event: "Events",
  order: "One-off orders",
};
export const KIND_LABEL: Record<EntryKind, string> = { ...TYPE_LABEL, consultation: "Consultation", checkin: "Pre-wedding check-in", buy: "Order flowers", off: "Time off" };
export const KIND_DOT: Record<EntryKind, string> = {
  wedding: "bg-kind-wedding",
  contract: "bg-kind-contract",
  event: "bg-kind-event",
  order: "bg-kind-order",
  consultation: "bg-kind-consultation",
  checkin: "bg-kind-wedding/50",
  buy: "bg-kind-buy",
  off: "bg-muted-foreground/40",
};
/** A Job's or Contract's state from the business logic, in a line. */
export function jobStatus(j: { type: WorkKind; stage: string | null; lostReason?: LostReason | null; date?: IsoDate | null }, on: IsoDate) {
  const s = jobState(j, on);
  if (s.kind === "lost") return `Lost at ${s.stage} (${LOST_REASONS[s.reason].toLowerCase()})`;
  return s.kind === "stage" ? s.stage : s.kind === "done" ? "Done" : "Upcoming";
}

export const INVOICE_STATE_LABEL: Record<InvoiceState, string> = {
  draft: "Draft",
  unpaid: "Unpaid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
};

export const PROPOSAL_STATUS_LABEL: Record<ProposalStatus, string> = {
  draft: "Draft",
  generated: "Generated",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
};

/** A Proposal section's price line: its price, "No price", or a prompt to choose an option. */
export const sectionPriceLabel = (price: number | null) => (price == null ? "Choose an option" : price ? money(price) : "No price");

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  replaced: "Replaced",
};

export const CONSULTATION_MODE_LABEL = { in_person: "In person", video: "Video call" } as const;

export const INVOICE_KIND_LABEL = {
  deposit: "Deposit",
  final: "Final balance",
  monthly: "Monthly",
  visit: "Visit",
  one_off: "One-off",
} as const;

export const CLIENT_KIND_LABEL = { individual: "Individual", couple: "Couple", business: "Business" } as const;
