import { refuse } from "./refusal";
import type { IsoDate } from "./dates";
import type { JobType } from "./pipeline";

/** One priced choice within a Proposal section, such as "Large bridal bouquet, £150". */
export interface ProposalOption {
  label: string;
  description: string;
  pricePence: number;
}

/**
 * A custom section of a Proposal. It may be descriptive only (no options), have one
 * priced option, or offer several options for the Client to choose between.
 */
export interface ProposalSection {
  title: string;
  description: string;
  options: ProposalOption[];
  /** Index of the chosen option when there is more than one. */
  chosen: number | null;
}

/** A service charge added beneath the sections, such as travel or set-up. */
export interface ProposalFee {
  label: string;
  pricePence: number;
}

export interface ProposalTotals {
  sectionsPence: number;
  feesPence: number;
  totalPence: number;
  depositPence: number;
  /** Titles of sections with several options and none chosen yet: left out of the total. */
  undecided: string[];
}

export const DEFAULT_DEPOSIT_PERCENT = 10;

/** The price a section adds: its only option, its chosen option, or nothing yet. */
export function sectionPrice(section: ProposalSection): number | null {
  if (section.options.length === 0) return 0;
  if (section.options.length === 1) return section.options[0]!.pricePence;
  const chosen = section.chosen == null ? undefined : section.options[section.chosen];
  return chosen ? chosen.pricePence : null;
}

/** Totals for the bottom of a Proposal: sections, fees, total and the suggested Deposit. */
export function proposalTotals(p: {
  sections: readonly ProposalSection[];
  fees: readonly ProposalFee[];
  depositPercent: number;
}): ProposalTotals {
  const undecided: string[] = [];
  let sectionsPence = 0;
  for (const s of p.sections) {
    const price = sectionPrice(s);
    if (price == null) undecided.push(s.title);
    else sectionsPence += price;
  }
  const feesPence = p.fees.reduce((sum, f) => sum + f.pricePence, 0);
  const totalPence = sectionsPence + feesPence;
  if (!Number.isFinite(p.depositPercent) || p.depositPercent < 0 || p.depositPercent > 100) refuse("The deposit must be between 0% and 100%.");
  return { sectionsPence, feesPence, totalPence, depositPence: Math.round((totalPence * p.depositPercent) / 100), undecided };
}

/** The deposit percentage typed in the editor: a whole number from 0 to 100, or the default when blank. */
export function readDepositPercent(raw: string): number {
  if (!raw.trim()) return DEFAULT_DEPOSIT_PERCENT;
  const n = Number(raw);
  if (!/^\d+$/.test(raw.trim()) || n > 100) refuse("The deposit should be a whole percentage from 0 to 100.");
  return n;
}

export const PROPOSAL_STATUSES = ["draft", "generated", "sent", "accepted", "declined"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

/** Statuses that mean the Client has seen the Proposal. */
const REACHED_CLIENT: readonly ProposalStatus[] = ["sent", "accepted", "declined"];

/** Whether a save takes a Proposal to accepted, rather than keeping it there. */
const accepts = (prevStatus: ProposalStatus, nextStatus: ProposalStatus) => nextStatus === "accepted" && prevStatus !== "accepted";

/**
 * The status and sent date to save when a Proposal's status is set, and whether this save is
 * the one that accepts it. It counts as sent on the first day it reaches the Client, which may
 * be when it is accepted or declined straight away.
 */
export function proposalStatusChange(
  existing: { status: ProposalStatus; sentOn: IsoDate | null },
  status: ProposalStatus,
  today: IsoDate,
): { status: ProposalStatus; sentOn: IsoDate | null; accepted: boolean } {
  return {
    status,
    sentOn: existing.sentOn ?? (REACHED_CLIENT.includes(status) ? today : null),
    accepted: accepts(existing.status, status),
  };
}

/**
 * The Job value to set when a Proposal is saved, or null to leave the value alone. Only the
 * save that accepts it sets the value, to the total so far: a rough guide, not an account
 * (undecided sections are left out, and Stripe holds what was really invoiced). Later saves
 * keep whatever the value is, even one typed by hand. A Contract's price lives on its
 * Schedule, and a total of nothing sets nothing.
 */
export function valueOnSave(
  prevStatus: ProposalStatus,
  nextStatus: ProposalStatus,
  jobType: JobType,
  proposal: Parameters<typeof proposalTotals>[0],
): number | null {
  if (!accepts(prevStatus, nextStatus) || jobType === "contract") return null;
  const { totalPence } = proposalTotals(proposal);
  return totalPence === 0 ? null : totalPence;
}

const LEGACY_TITLES: Record<string, string> = {
  palette: "Colour palette and style",
  ceremony: "Ceremony flowers",
  reception: "Reception flowers",
  personal: "Personal flowers",
  notes: "Notes and terms",
};

/**
 * Read stored sections, accepting the first version's fixed text sections
 * ({ palette: "…", ceremony: "…" }) as descriptive sections.
 */
export function readSections(raw: unknown): ProposalSection[] {
  if (Array.isArray(raw)) return raw as ProposalSection[];
  if (raw && typeof raw === "object") {
    return Object.entries(raw as Record<string, string>)
      .filter(([, text]) => typeof text === "string" && text.trim())
      .map(([key, text]) => ({ title: LEGACY_TITLES[key] ?? key, description: text, options: [], chosen: null }));
  }
  return [];
}

/** The headline a Proposal opens with, captured when it is started and editable after. */
export interface ProposalHeadline {
  names: string;
  date: IsoDate | null;
  venue: string;
}
