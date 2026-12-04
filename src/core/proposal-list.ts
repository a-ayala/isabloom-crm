import type { IsoDate } from "./dates";
import type { Folder } from "./couple";
import { coupleValue, proposalTotals, type ProposalFee, type ProposalMadeIn, type ProposalSection } from "./proposal";

/** The Proposals page's views: weddings still to come (and those with no date yet), those past, or every one. */
export const PROPOSAL_VIEWS = ["upcoming", "past", "all"] as const;
export type ProposalView = (typeof PROPOSAL_VIEWS)[number];

interface ListedProposal {
  id: string;
  coupleId: string;
  names: string | null;
  date: IsoDate | null;
  venue: string | null;
  madeIn: ProposalMadeIn;
  canvaUrl: string | null;
  canvaPricePence: number | null;
  sections: readonly ProposalSection[];
  fees: readonly ProposalFee[];
  depositPercent: number;
  pdfMadeAt: string | null;
}

/** A Proposal as the Proposals page lists it. */
export interface ProposalListRow {
  id: string;
  coupleId: string;
  names: string;
  date: IsoDate | null;
  venue: string | null;
  folder: Folder;
  madeIn: ProposalMadeIn;
  canvaUrl: string | null;
  /** The Couple's Value from it, or null when it has no price yet. */
  valuePence: number | null;
  /** Sections whose Option is still to be chosen: the total waits on them. */
  undecided: string[];
  pdfMadeAt: string | null;
}

/**
 * Every Proposal in one list, for the view asked for: upcoming soonest first (no date last), past
 * latest first. Its names, date and venue are the Proposal's headline, else the Couple's.
 */
export function proposalList(
  proposals: readonly ListedProposal[],
  couples: readonly { id: string; names: string; date: IsoDate | null; venue: string | null; folder: Folder }[],
  view: ProposalView,
  today: IsoDate,
): ProposalListRow[] {
  const rows = proposals.flatMap((p): ProposalListRow[] => {
    const couple = couples.find((c) => c.id === p.coupleId);
    if (!couple) return [];
    const editor = p.madeIn !== "canva";
    return [
      {
        id: p.id,
        coupleId: p.coupleId,
        names: p.names || couple.names,
        date: p.date ?? couple.date,
        venue: p.venue ?? couple.venue,
        folder: couple.folder,
        madeIn: p.madeIn,
        canvaUrl: p.canvaUrl,
        valuePence: coupleValue(p),
        undecided: editor ? proposalTotals(p).undecided : [],
        pdfMadeAt: editor ? p.pdfMadeAt : null,
      },
    ];
  });
  const past = (r: ProposalListRow) => r.date != null && r.date < today;
  if (view === "past") return rows.filter(past).sort((a, b) => b.date!.localeCompare(a.date!));
  const upcoming = rows.filter((r) => !past(r)).sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  if (view === "upcoming") return upcoming;
  return [...upcoming, ...rows.filter(past).sort((a, b) => b.date!.localeCompare(a.date!))];
}
