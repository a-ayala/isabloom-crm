import { refuse } from "./refusal";
import type { IsoDate } from "./dates";

/**
 * One price within a Proposal section, with an optional description, such as "£100, a small
 * bouquet". Priced as one price for the option, or, with a quantity, at a price each: 10
 * buttonholes at £9 each.
 */
export interface ProposalOption {
  /** The option's price, or with a quantity, the price of each. */
  pricePence: number;
  description: string;
  /** How many, when it is priced per unit. */
  quantity?: number;
}

/** What an option costs: its price, or its quantity at its price each. */
export const optionPrice = (o: ProposalOption): number => o.pricePence * (o.quantity ?? 1);

/** A per-unit option's quantity as typed: a whole number from 1. */
export function readQuantity(raw: string, what: string): number {
  const v = raw.trim();
  if (!/^\d+$/.test(v) || Number(v) < 1) refuse(`Give ${what} a quantity, such as 10.`);
  return Number(v);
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
  /** The Part it sits under on the Proposal pages, such as "The Ceremony". Blank for none. */
  part?: string;
  /** Gallery Photos shown beside it on the Proposal pages, in order: up to SECTION_MAX_PHOTOS. */
  photos?: string[];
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
  if (section.options.length === 1) return optionPrice(section.options[0]!);
  const chosen = section.chosen == null ? undefined : section.options[section.chosen];
  return chosen ? optionPrice(chosen) : null;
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

/**
 * How a Proposal is made: built in the CRM's editor and laid out as the Proposal pages, or made by
 * hand in Canva, when the CRM keeps only its link and the price she types (ADR 0012).
 */
export const PROPOSAL_MADE_IN = ["editor", "canva"] as const;
export type ProposalMadeIn = (typeof PROPOSAL_MADE_IN)[number];

/** The way a Proposal is made, as posted: anything but "canva" is the editor. */
export const readMadeIn = (raw: string): ProposalMadeIn => (raw === "canva" ? "canva" : "editor");

/** A Canva design's link as she pastes it: blank is none, anything else must be a canva.com link. */
export function readCanvaLink(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (!/^https:\/\/([a-z0-9-]+\.)*canva\.com\//i.test(url)) refuse("The design link should be a canva.com link.");
  return url;
}

/**
 * A Couple's Value: its Proposal total as it stands today, or null before there is a
 * Proposal. A Proposal made in Canva is worth the price she typed for it, or nothing yet.
 * Never locked (ADR 0007). Sections still waiting for a choice are left out until one is chosen.
 */
export function coupleValue(
  p: (Parameters<typeof proposalTotals>[0] & { madeIn?: ProposalMadeIn; canvaPricePence?: number | null }) | null | undefined,
): number | null {
  if (!p) return null;
  if (p.madeIn === "canva") return p.canvaPricePence ?? null;
  return proposalTotals(p).totalPence;
}

/** Most colours a Proposal's palette holds: enough for a florist's palette, few enough to read at a glance. */
export const PALETTE_MAX_COLOURS = 8;

/**
 * The colours of a Proposal's palette, as picked in the editor: kept in order, written one way
 * (lower-case #rrggbb) and each once.
 */
export function readPaletteColours(raw: readonly string[]): string[] {
  const colours: string[] = [];
  for (const r of raw) {
    const c = r.trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(c)) refuse("Pick each palette colour from the colour picker.");
    if (!colours.includes(c)) colours.push(c);
  }
  if (colours.length > PALETTE_MAX_COLOURS) refuse(`A palette holds up to ${PALETTE_MAX_COLOURS} colours.`);
  return colours;
}

/** The headline a Proposal opens with, captured when it is started and editable after. */
export interface ProposalHeadline {
  names: string;
  date: IsoDate | null;
  venue: string;
}
