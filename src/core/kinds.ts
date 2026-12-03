import type { InvoiceKind } from "./billing";

/** The kinds of Job: one dated piece of work for a Client. */
export type JobType = "wedding" | "event" | "order";
export const JOB_TYPES: readonly JobType[] = ["wedding", "event", "order"];

/** Anything with its own Pipeline, Quotes and Invoices: a Job, or a Contract. */
export type WorkKind = JobType | "contract";

/**
 * Everything that differs between the kinds of work, in one place. Rules elsewhere read
 * these instead of asking "is this a wedding?".
 */
export interface KindRules {
  /** Lower case, for sentences: "wedding", "one-off order". */
  label: string;
  /** The ordered Stages, or null for work without a Pipeline (One-off orders). */
  pipeline: readonly string[] | null;
  /** The first Stage at which the date is committed. Null when it is booked when taken. */
  bookedFrom: string | null;
  /** How it is priced: a designed Proposal (Weddings) or Quotes. */
  offer: "proposal" | "quote";
  /**
   * Whether its price is typed by hand as well as set by an accepted Quote: a One-off order's
   * value, a Contract's price per Visit. A Wedding's or Event's value only comes from its offer.
   */
  priceTyped: boolean;
  /** Whether it has a day to plan (delivery, set-up, breakdown) in its Details. */
  takesDay: boolean;
  takesConsultations: boolean;
  /** The kinds of Invoice it takes, in the order to offer them. */
  invoiceKinds: readonly InvoiceKind[];
  /** Days before the work that the Buy list falls due, or null for none. */
  buyLeadDays: number | null;
}

export const KINDS: Record<WorkKind, KindRules> = {
  wedding: {
    label: "wedding",
    pipeline: ["Enquiry", "Consultation", "Proposal", "Deposit taken & booked", "Final details", "Done"],
    bookedFrom: "Deposit taken & booked",
    offer: "proposal",
    priceTyped: false,
    takesDay: true,
    takesConsultations: true,
    invoiceKinds: ["deposit", "final"],
    buyLeadDays: 3,
  },
  event: {
    label: "event",
    pipeline: ["Enquiry", "Quoted", "Booked", "Done"],
    bookedFrom: "Booked",
    offer: "quote",
    priceTyped: false,
    takesDay: true,
    takesConsultations: true,
    invoiceKinds: ["one_off"],
    buyLeadDays: 1,
  },
  order: {
    label: "one-off order",
    pipeline: null,
    bookedFrom: null,
    offer: "quote",
    priceTyped: true,
    takesDay: false,
    takesConsultations: false,
    invoiceKinds: ["one_off"],
    buyLeadDays: null,
  },
  contract: {
    label: "contract",
    pipeline: ["Enquiry", "Quoted", "Active", "Ended"],
    bookedFrom: "Active",
    offer: "quote",
    priceTyped: true,
    takesDay: false,
    takesConsultations: true,
    invoiceKinds: ["monthly", "visit"],
    buyLeadDays: 1,
  },
};

/** "A wedding", "An event": a kind to start a sentence with. */
export const aKind = (kind: WorkKind) => `${kind === "event" ? "An" : "A"} ${KINDS[kind].label}`;

/**
 * The title new work gets unless the Florist types one: the Client's name, then the kind,
 * such as "Harriet Hart wedding". Prefixing the name keeps lists readable at a glance.
 */
export const defaultTitle = (clientName: string, kind: WorkKind) => `${clientName.trim()} ${KINDS[kind].label}`;
