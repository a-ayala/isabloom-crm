import { addMonths, type IsoDate } from "./dates";
import { proposalTotals, sectionPrice, type ProposalFee, type ProposalSection } from "./proposal";

/**
 * The Canva copy: the Proposal the Florist sends, laid out in her own Canva design. The CRM
 * fills it through Canva's autofill, which takes one flat list of named text fields. Her
 * brand template names its fields to match these, so the names below are the contract
 * between the two (docs/canva.md lists them for setting up the template).
 *
 * Autofill cannot add pages, so the template holds a fixed number of Section and Fee slots.
 * Slots past the last Section are filled with blanks for her to delete, and Sections that
 * don't fit are named so the page can say so. Swatch colours can't be autofilled either:
 * only the Palette's words are.
 */
export const CANVA_SECTION_SLOTS = 8;
export const CANVA_FEE_SLOTS = 4;

export interface CanvaCopyInput {
  names: string | null;
  date: IsoDate | null;
  venue: string | null;
  palette: string | null;
  sections: readonly ProposalSection[];
  fees: readonly ProposalFee[];
  depositPercent: number;
}

export interface CanvaCopy {
  /** Field name to text, for every field of the template. */
  fields: Record<string, string>;
  /** Titles of Sections that didn't fit the template's slots. */
  leftOut: string[];
}

/** The text for each of the template's fields, worked out from the Proposal as it stands. */
export function canvaCopy(p: CanvaCopyInput): CanvaCopy {
  const totals = proposalTotals(p);
  const [name1 = "", name2 = ""] = splitNames(p.names ?? "");
  const fields: Record<string, string> = {
    name_1: name1,
    name_2: name2,
    date: p.date ? dateWords(p.date) : "",
    venue: p.venue ?? "",
    palette: plainText(p.palette),
  };

  p.sections.slice(0, CANVA_SECTION_SLOTS).forEach((s, i) => fillSection(fields, i + 1, s));
  for (let n = p.sections.length + 1; n <= CANVA_SECTION_SLOTS; n++) fillSection(fields, n, null);

  for (let n = 1; n <= CANVA_FEE_SLOTS; n++) {
    const fee = p.fees[n - 1];
    fields[`fee_${n}_label`] = fee?.label ?? "";
    fields[`fee_${n}_price`] = fee ? pounds(fee.pricePence) : "";
  }

  // A Section still waiting for a choice leaves the sums open, as her summary page shows "TBC".
  const open = totals.undecided.length > 0;
  fields.arrangements = open ? "TBC" : pounds(totals.sectionsPence);
  fields.total = open ? "TBC" : pounds(totals.totalPence);
  fields.deposit = open ? "TBC" : pounds(totals.depositPence);
  fields.balance_due = p.date ? dateWords(addMonths(p.date, -1)) : "";

  return { fields, leftOut: p.sections.slice(CANVA_SECTION_SLOTS).map((s) => s.title) };
}

function fillSection(fields: Record<string, string>, n: number, s: ProposalSection | null) {
  fields[`section_${n}_title`] = s?.title ?? "";
  fields[`section_${n}_description`] = s ? plainText(s.description) : "";
  fields[`section_${n}_price`] = s ? priceLines(s) : "";
}

/** One price, or one line per Option ("£150, large") when the couple has a choice. */
function priceLines(s: ProposalSection): string {
  if (s.options.length === 0) return "";
  if (s.options.length === 1) return withWords(s.options[0]!.pricePence, s.options[0]!.description);
  if (sectionPrice(s) != null && s.chosen != null) return withWords(s.options[s.chosen]!.pricePence, s.options[s.chosen]!.description);
  return s.options.map((o) => withWords(o.pricePence, o.description)).join("\n");
}

const withWords = (pence: number, words: string) => {
  const w = plainText(words);
  return w ? `${pounds(pence)}, ${w}` : pounds(pence);
};

/** "Janine & Alex" to its two names for the cover; one name stays one. */
function splitNames(names: string): string[] {
  return names
    .split(/\s*(?:&|\band\b)\s*/i)
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 2);
}

/** Pence as her proposals write it: "£85", "£1,250", "£12.50". */
export function pounds(pence: number): string {
  const whole = pence % 100 === 0;
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: whole ? 0 : 2 }).format(pence / 100);
}

/** "7th November 2027". */
export function dateWords(d: IsoDate): string {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
  return `${day}${ordinal(day)} ${month} ${y}`;
}

const ordinal = (n: number) => (n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

/** The editor's rich text as plain text for Canva: paragraphs kept, list items as bullets. */
export function plainText(value: string | null | undefined): string {
  if (!value) return "";
  if (!/<[a-z][^>]*>/i.test(value)) return value.trim();
  return value
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/(p|li)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
