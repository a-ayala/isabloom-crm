import { addMonths, type IsoDate } from "./dates";
import { dateWords, optionPriceWords, plainText, pounds, splitNames } from "./proposal-words";
import { proposalTotals, type ProposalFee, type ProposalSection } from "./proposal";
import { refuse } from "./refusal";

/**
 * The Proposal pages: the Proposal as the Florist sends it, laid out by the CRM in the design of
 * her Canva template (A4 landscape) and printed to a PDF. This works out what goes on each page;
 * the page only draws it (ADR 0003).
 *
 * The cover comes first, then the vision page (the Style, the Colour Palette and the Flowers,
 * always page 2 and always one page), then the Sections, then the summary. Sections are grouped by their Part, and each Part
 * starts a new page under its heading. Two short Sections share a page, the second mirrored, as
 * in her template; a long one takes a page of its own.
 */
export interface ProposalPagesInput {
  names: string | null;
  date: IsoDate | null;
  venue: string | null;
  /** Rich text from the editor. */
  style: string | null;
  flowers: string | null;
  palette: string | null;
  paletteColours: readonly string[];
  sections: readonly ProposalSection[];
  fees: readonly ProposalFee[];
  depositPercent: number;
  /** The summary's notes, rich text. */
  notes: string | null;
  /** Gallery Photos for the Style (up to STYLE_MAX_PHOTOS) and the Flowers (any number). */
  stylePhotos: readonly string[];
  flowerPhotos: readonly string[];
  /** Every Photo still in the Gallery: one taken out since is left off the pages. */
  gallery: readonly string[];
}

/** Photos beside a Section: 1 fills its space, 2 sit side by side, 3 are one large and two stacked, 4 are a 2 × 2 grid. */
export const SECTION_MAX_PHOTOS = 4;
/** Photos under the Style on the vision page, as in her template. */
export const STYLE_MAX_PHOTOS = 2;

/** Photo ids as the editor posts them, in order and each once; refused past the most that fit. */
export function readPhotoIds(raw: readonly string[], max: number | null, where: string): string[] {
  const ids = [...new Set(raw.map((r) => r.trim()).filter(Boolean))];
  if (max != null && ids.length > max) refuse(`${where} can have up to ${max} photo${max === 1 ? "" : "s"}.`);
  return ids;
}

/**
 * Square photos in a box: how many columns, and how big each square is, so that n squares fit
 * the box as large as they can. The Flowers' photos use it to always fit on the vision page.
 */
export function squareGrid(n: number, width: number, height: number, gap: number): { columns: number; size: number } {
  let best = { columns: Math.max(1, n), size: 0 };
  for (let rows = 1; rows <= Math.max(1, n); rows++) {
    const columns = Math.ceil(n / rows);
    const size = Math.floor(Math.min((width - gap * (columns - 1)) / columns, (height - gap * (rows - 1)) / rows));
    if (size > best.size) best = { columns, size };
  }
  return best;
}

// The Flowers' photos sit in a box the width of the page's content and 150 px tall, at most
// 152 px a square, as in her template.
const FLOWERS_BOX = { width: 964, height: 150, gap: 4, max: 152 };

export interface PageSection {
  title: string;
  /** Rich text, as the editor keeps it. */
  description: string;
  options: { description: string; price: string }[];
  /** Gallery Photo ids, at most SECTION_MAX_PHOTOS. */
  photos: string[];
  /** Half a page, beside another Section, or a whole page. */
  size: "half" | "whole";
  /** Which side its words sit on; photos take the other. */
  textSide: "left" | "right";
  /** Too long even for a page of its own: the page warns her to shorten it. */
  tooLong: boolean;
}

export type ProposalPage =
  | { kind: "cover"; names: string[]; date: string | null; venue: string | null }
  | {
      kind: "vision";
      style: string | null;
      stylePhotos: string[];
      palette: string | null;
      colours: string[];
      flowers: string | null;
      flowerPhotos: string[];
      /** The Flowers' photos as squares that fit the page however many there are. */
      flowerGrid: { columns: number; size: number };
    }
  | { kind: "sections"; heading: string | null; sections: PageSection[] }
  | { kind: "summary"; rows: { label: string; price: string; note: string | null }[]; total: string; terms: string[]; notes: string | null };

/** The Parts her template groups Sections under, offered in the editor. She can type any other. */
export const PROPOSAL_PARTS = ["The Bridal Party & Groomsmen", "The Ceremony", "The Reception"] as const;

// How much text fits, measured on her template: letter-spaced body text at 13.3 px, line height
// 1.4. A half-page Section's words sit in a box about 460 px wide (about 50 characters a line) and
// 12 lines tall; a whole page's in a column about 367 px wide (about 40) and 30 lines tall. Blank
// lines between paragraphs count as lines.
const HALF = { perLine: 50, lines: 12 };
const WHOLE = { perLine: 40, lines: 30 };

export function proposalPages(p: ProposalPagesInput): ProposalPage[] {
  const pages: ProposalPage[] = [
    { kind: "cover", names: splitNames(p.names ?? ""), date: p.date ? dateWords(p.date, true) : null, venue: p.venue?.trim() || null },
  ];

  const style = filled(p.style);
  const palette = filled(p.palette);
  const flowers = filled(p.flowers);
  const kept = (ids: readonly string[] | undefined) => (ids ?? []).filter((id) => p.gallery.includes(id));
  const flowerPhotos = kept(p.flowerPhotos);
  const grid = squareGrid(flowerPhotos.length, FLOWERS_BOX.width, FLOWERS_BOX.height, FLOWERS_BOX.gap);
  pages.push({
    kind: "vision",
    style,
    stylePhotos: kept(p.stylePhotos).slice(0, STYLE_MAX_PHOTOS),
    palette,
    colours: [...p.paletteColours],
    flowers,
    flowerPhotos,
    flowerGrid: { columns: grid.columns, size: Math.min(grid.size, FLOWERS_BOX.max) },
  });

  let page: Extract<ProposalPage, { kind: "sections" }> | null = null;
  let part: string | null | undefined;
  for (const s of p.sections) {
    const heading = s.part?.trim() || null;
    const placed = { ...placeSection(s), photos: kept(s.photos).slice(0, SECTION_MAX_PHOTOS) };
    const sharing = page && heading === part && placed.size === "half" && page.sections.length === 1 && page.sections[0]!.size === "half";
    if (sharing) page!.sections.push({ ...placed, textSide: "right" });
    else pages.push((page = { kind: "sections", heading, sections: [placed] }));
    part = heading;
  }

  pages.push(summary(p));
  return pages;
}

function placeSection(s: ProposalSection): Omit<PageSection, "photos"> {
  const shown = s.options.length > 1 && s.chosen != null && s.options[s.chosen] ? [s.options[s.chosen]!] : s.options;
  const options = shown.map((o) => ({ description: o.description, price: optionPriceWords(o) }));
  const paragraphs = [plainText(s.description), ...options.flatMap((o) => [o.description, o.price])].filter(Boolean).flatMap((t) => t.split(/\n+/));
  const lines = (perLine: number) => paragraphs.reduce((n, t) => n + Math.max(1, Math.ceil(t.length / perLine)), 0) + Math.max(0, paragraphs.length - 1);
  const size = lines(HALF.perLine) <= HALF.lines ? "half" : "whole";
  return { title: s.title, description: s.description, options, size, textSide: "left", tooLong: lines(WHOLE.perLine) > WHOLE.lines };
}

/**
 * Her summary: each Fee, then the Sections already settled as "Arrangements", noting those still
 * open. The total waits until every choice is made.
 */
function summary(p: ProposalPagesInput): ProposalPage {
  const totals = proposalTotals(p);
  const open = totals.undecided.length > 0;
  return {
    kind: "summary",
    rows: [
      ...p.fees.map((f) => ({ label: f.label, price: pounds(f.pricePence), note: null })),
      { label: "Arrangements", price: pounds(totals.sectionsPence), note: open ? `excluding ${totals.undecided.join(", ")}` : null },
    ],
    total: open ? "TBC" : pounds(totals.totalPence),
    terms: [
      `A deposit of ${p.depositPercent}% is payable to secure your booking`,
      ...(p.date ? [`The remaining balance would be due on or before ${dateWords(addMonths(p.date, -1))}`] : []),
    ],
    notes: filled(p.notes),
  };
}

const filled = (rich: string | null) => (plainText(rich) ? rich : null);

/** The PDF's file name, as she names her proposals: "Priya & Tom 23rd August 2027.pdf". */
export function proposalPdfName(names: string | null, date: IsoDate | null): string {
  const name = [names?.trim() || "Proposal", date ? dateWords(date) : ""].filter(Boolean).join(" ");
  return `${name.replace(/[\\/:*?"<>|]+/g, "").slice(0, 120)}.pdf`;
}
