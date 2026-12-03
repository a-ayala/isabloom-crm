/**
 * Insights context, pure part. Gathers facts about booked Weddings for later analysis.
 * It reads the shapes the core publishes and owns nothing else in the book. Turning these
 * facts into an Insight the Florist reads comes later; until then they are stored as JSON.
 */
import { isBooked, proposalTotals, revenue, sectionPrice, type IsoDate, type MoneyInvoice, type ProposalFee, type ProposalSection, type Stage } from "../core";

/** Bump when the shape of BookedWeddingFacts changes, so old snapshots can still be read. */
export const FACTS_VERSION = 2;

/** How long after the day a Wedding is still snapshotted, so the last week is caught. */
const DAYS_AFTER_THE_DAY = 7;

export interface WeddingInput {
  wedding: {
    id: string;
    stage: Stage;
    lostOn: IsoDate | null;
    date: IsoDate | null;
    venue: string | null;
    budgetPence: number | null;
    createdAt: string;
  };
  invoices: readonly (MoneyInvoice & { paidAt: string | null })[];
  proposal?: {
    sentOn: IsoDate | null;
    sections: readonly ProposalSection[];
    fees: readonly ProposalFee[];
    depositPercent: number;
  } | null;
}

/** A gap between two amounts: how much more (or, negative, less) the second is. */
export interface Gap {
  pence: number;
  /** Rounded to one decimal place. Null when the first amount is zero. */
  percent: number | null;
}

export interface BookedWeddingFacts {
  version: typeof FACTS_VERSION;
  weddingDate: IsoDate | null;
  venue: string | null;
  stage: Stage;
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
    proposalSentOn: IsoDate | null;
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
 * Whether a Wedding is snapshotted on a run: Booked (or Done) and not Lost, until a week after
 * the day. A Wedding never snapshotted yet is always taken once, so weddings booked before
 * Insights existed are caught on the first run.
 */
export function takesSnapshot(w: WeddingInput["wedding"], today: IsoDate, alreadySnapshotted: boolean): boolean {
  if (!isBooked(w)) return false;
  if (!alreadySnapshotted) return true;
  if (!w.date) return true;
  return daysBetween(w.date, today)! <= DAYS_AFTER_THE_DAY;
}

/** The facts about one booked Wedding, as they stand today. */
export function bookedWeddingFacts({ wedding: w, invoices, proposal }: WeddingInput): BookedWeddingFacts {
  const sections = proposal?.sections ?? [];
  const totals = proposal ? proposalTotals({ sections, fees: proposal.fees, depositPercent: proposal.depositPercent }) : null;
  const valuePence = totals?.totalPence ?? null;
  const money = revenue(invoices);
  const paidDeposits = invoices.filter((i) => i.kind === "deposit" && i.status === "paid");
  const depositPaidOn = paidDeposits.map((i) => (i.paidAt ? day(i.paidAt) : null)).filter((d): d is IsoDate => !!d).sort()[0] ?? null;
  const enquiredOn = day(w.createdAt);
  return {
    version: FACTS_VERSION,
    weddingDate: w.date,
    venue: w.venue,
    stage: w.stage,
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
      depositPaidPence: paidDeposits.reduce((sum, i) => sum + i.amountPence, 0),
    },
    timeline: {
      enquiredOn,
      proposalSentOn: proposal?.sentOn ?? null,
      depositPaidOn,
      daysEnquiryToDeposit: daysBetween(enquiredOn, depositPaidOn),
      daysDepositToWedding: daysBetween(depositPaidOn, w.date),
    },
  };
}
