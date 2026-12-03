/**
 * Insights context, pure part. Gathers facts about booked Weddings for later analysis.
 * It reads the shapes the core publishes and owns nothing else in the book. Turning these
 * facts into an Insight the Florist reads comes later; until then they are stored as JSON.
 */
import { isBooked, isLost, jobRevenue, proposalTotals, readSections, sectionPrice, type InvoiceSummary, type IsoDate, type JobType, type LostReason, type ProposalFee } from "../core";

/** Bump when the shape of BookedWeddingFacts changes, so old snapshots can still be read. */
export const FACTS_VERSION = 1;

/** How long after the day a Wedding is still snapshotted, so the last week is caught. */
const DAYS_AFTER_THE_DAY = 7;

export interface WeddingInput {
  job: {
    id: string;
    type: JobType;
    stage: string | null;
    lostReason?: LostReason | null;
    date?: IsoDate | null;
    venue?: string | null;
    valuePence?: number | null;
    budgetPence?: number | null;
    createdAt: string;
  };
  invoices: readonly (Omit<InvoiceSummary, "amountPence"> & { amountPence: number | null; paidAt?: string | null })[];
  proposal?: {
    status: string;
    sentOn?: IsoDate | null;
    sections: unknown;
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
  stage: string | null;
  budgetPence: number | null;
  proposedPence: number | null;
  valuePence: number | null;
  /** Proposal total against the Client's budget. */
  proposedVsBudget: Gap | null;
  /** Job value (what was agreed) against the Client's budget. */
  valueVsBudget: Gap | null;
  /** Job value against the Proposal total: how much the price moved after proposing. */
  valueVsProposed: Gap | null;
  proposal: {
    status: string;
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
 * Whether a Job is snapshotted on a run: a Wedding with its deposit taken (Booked), not
 * Lost, until a week after the day. A Wedding never snapshotted yet is always taken once,
 * so weddings booked before Insights existed are caught on the first run.
 */
export function takesSnapshot(job: WeddingInput["job"], today: IsoDate, alreadySnapshotted: boolean): boolean {
  if (job.type !== "wedding") return false;
  if (isLost(job) || !isBooked(job)) return false;
  if (!alreadySnapshotted) return true;
  if (!job.date) return true;
  return daysBetween(job.date, today)! <= DAYS_AFTER_THE_DAY;
}

/** The facts about one booked Wedding, as they stand today. */
export function bookedWeddingFacts({ job, invoices, proposal }: WeddingInput): BookedWeddingFacts {
  const sections = proposal ? readSections(proposal.sections) : [];
  const totals = proposal ? proposalTotals({ sections, fees: proposal.fees, depositPercent: proposal.depositPercent }) : null;
  const proposedPence = totals?.totalPence ?? null;
  const revenue = jobRevenue(invoices.map((i) => ({ ...i, amountPence: i.amountPence ?? 0 })));
  const paidDeposits = invoices.filter((i) => i.kind === "deposit" && i.status === "paid");
  const depositPaidOn = paidDeposits.map((i) => (i.paidAt ? day(i.paidAt) : null)).filter((d): d is IsoDate => !!d).sort()[0] ?? null;
  const enquiredOn = day(job.createdAt);
  return {
    version: FACTS_VERSION,
    weddingDate: job.date ?? null,
    venue: job.venue ?? null,
    stage: job.stage,
    budgetPence: job.budgetPence ?? null,
    proposedPence,
    valuePence: job.valuePence ?? null,
    proposedVsBudget: gap(job.budgetPence, proposedPence),
    valueVsBudget: gap(job.budgetPence, job.valuePence),
    valueVsProposed: gap(proposedPence, job.valuePence),
    proposal:
      proposal && totals
        ? {
            status: proposal.status,
            sections: sections.map((s) => ({ title: s.title, pricePence: sectionPrice(s), options: s.options.length })),
            feesPence: totals.feesPence,
            undecided: totals.undecided.length,
          }
        : null,
    money: {
      invoicedPence: revenue.invoicedPence,
      paidPence: revenue.paidPence,
      depositPaidPence: paidDeposits.reduce((sum, i) => sum + (i.amountPence ?? 0), 0),
    },
    timeline: {
      enquiredOn,
      proposalSentOn: proposal?.sentOn ?? null,
      depositPaidOn,
      daysEnquiryToDeposit: daysBetween(enquiredOn, depositPaidOn),
      daysDepositToWedding: daysBetween(depositPaidOn, job.date ?? null),
    },
  };
}
