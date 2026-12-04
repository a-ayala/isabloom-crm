/**
 * Insights context, pure part. Gathers facts about booked Couples for later analysis.
 * It reads the shapes the core publishes and owns nothing else in the book. Turning these
 * facts into an Insight the Florist reads comes later; until then they are stored as JSON.
 */
import { coupleValue, isBooked, proposalTotals, revenue, sectionPrice, type IsoDate, type MoneyInvoice, type ProposalFee, type ProposalSection, type Folder } from "../core";

/** Bump when the shape of BookedCoupleFacts changes, so old snapshots can still be read. */
export const FACTS_VERSION = 4;

/** How long after the day a Couple is still snapshotted, so the last week is caught. */
const DAYS_AFTER_THE_DAY = 7;

export interface CoupleInput {
  couple: {
    id: string;
    folder: Folder;
    date: IsoDate | null;
    venue: string | null;
    budgetPence: number | null;
    createdAt: string;
  };
  invoices: readonly (MoneyInvoice & { paidAt: string | null })[];
  proposal?: {
    sections: readonly ProposalSection[];
    fees: readonly ProposalFee[];
    depositPercent: number;
    madeIn?: "editor" | "canva";
    canvaPricePence?: number | null;
  } | null;
}

/** A gap between two amounts: how much more (or, negative, less) the second is. */
export interface Gap {
  pence: number;
  /** Rounded to one decimal place. Null when the first amount is zero. */
  percent: number | null;
}

export interface BookedCoupleFacts {
  version: typeof FACTS_VERSION;
  weddingDate: IsoDate | null;
  venue: string | null;
  /** Version 2 and before kept the Stage instead, from before Folders (ADR 0009). */
  folder: Folder;
  budgetPence: number | null;
  /** The Value: the Proposal total as it stood that day. */
  valuePence: number | null;
  /** The Value against the couple's budget. */
  valueVsBudget: Gap | null;
  proposal: {
    sections: { title: string; pricePence: number | null; options: number }[];
    feesPence: number;
    undecided: number;
  } | null;
  money: { invoicedPence: number; paidPence: number; depositPaidPence: number };
  timeline: {
    enquiredOn: IsoDate;
    depositPaidOn: IsoDate | null;
    daysEnquiryToDeposit: number | null;
    daysDepositToWedding: number | null;
  };
}

const day = (moment: string): IsoDate => moment.slice(0, 10);

function daysBetween(from: IsoDate | null, to: IsoDate | null): number | null {
  if (!from || !to) return null;
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function gap(from: number | null | undefined, to: number | null | undefined): Gap | null {
  if (from == null || to == null) return null;
  const pence = to - from;
  return { pence, percent: from === 0 ? null : Math.round((pence / from) * 1000) / 10 };
}

/**
 * Whether a Couple is snapshotted on a run: filed in Booked or Done, until a week after
 * the day. A Couple never snapshotted yet is always taken once, so couples booked before
 * Insights existed are caught on the first run.
 */
export function takesSnapshot(w: CoupleInput["couple"], today: IsoDate, alreadySnapshotted: boolean): boolean {
  if (!isBooked(w)) return false;
  if (!alreadySnapshotted) return true;
  if (!w.date) return true;
  return daysBetween(w.date, today)! <= DAYS_AFTER_THE_DAY;
}

/** The facts about one booked Couple, as they stand today. */
export function bookedCoupleFacts({ couple: w, invoices, proposal }: CoupleInput): BookedCoupleFacts {
  const sections = proposal?.sections ?? [];
  const totals = proposal ? proposalTotals({ sections, fees: proposal.fees, depositPercent: proposal.depositPercent }) : null;
  const valuePence = coupleValue(proposal);
  const money = revenue(invoices);
  // Each Deposit paid: a Stripe Deposit, or a Wedding invoice's Deposit, on the day it was paid.
  const paidDeposits = invoices.flatMap((i) => {
    if (i.kind === "deposit" && i.status === "paid") return [{ on: i.paidAt ? day(i.paidAt) : null, pence: i.amountPence }];
    if (i.kind === "wedding" && i.status !== "void" && i.depositPaidAt) return [{ on: day(i.depositPaidAt), pence: i.depositPence ?? 0 }];
    return [];
  });
  const depositPaidOn = paidDeposits.map((p) => p.on).filter((d): d is IsoDate => !!d).sort()[0] ?? null;
  const enquiredOn = day(w.createdAt);
  return {
    version: FACTS_VERSION,
    weddingDate: w.date,
    venue: w.venue,
    folder: w.folder,
    budgetPence: w.budgetPence,
    valuePence,
    valueVsBudget: gap(w.budgetPence, valuePence),
    proposal: totals
      ? {
          sections: sections.map((s) => ({ title: s.title, pricePence: sectionPrice(s), options: s.options.length })),
          feesPence: totals.feesPence,
          undecided: totals.undecided.length,
        }
      : null,
    money: {
      invoicedPence: money.invoicedPence,
      paidPence: money.paidPence,
      depositPaidPence: paidDeposits.reduce((sum, p) => sum + p.pence, 0),
    },
    timeline: {
      enquiredOn,
      depositPaidOn,
      daysEnquiryToDeposit: daysBetween(enquiredOn, depositPaidOn),
      daysDepositToWedding: daysBetween(depositPaidOn, w.date),
    },
  };
}
