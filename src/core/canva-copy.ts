import { addMonths, type IsoDate } from "./dates";
import { refuse } from "./refusal";
import { optionPrice, proposalTotals, type ProposalFee, type ProposalOption, type ProposalSection } from "./proposal";

/**
 * The Canva copy: the Proposal the Florist sends, laid out in her own Canva design. The CRM
 * fills it through Canva's autofill, which takes one flat list of named text fields. Her
 * brand template names its fields to match these, so the names below are the contract
 * between the two (docs/canva.md lists them for setting up the template).
 *
 * Autofill cannot add pages, so the template holds a fixed number of Section slots. Slots past
 * the last are filled with blanks for her to delete, and Sections that don't fit are named so
 * the page can say so. Swatch colours and photos can't come from the CRM: only the Palette's
 * words do.
 */
/** Sections her template has room for: two on the bridal party pages, then one a page. */
export const CANVA_SECTION_SLOTS = 6;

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
    date: p.date ? dateWords(p.date, true) : "",
    venue: p.venue ?? "",
    palette: plainText(p.palette),
  };

  for (let n = 1; n <= CANVA_SECTION_SLOTS; n++) {
    const s = p.sections[n - 1];
    fields[`section_${n}_title`] = s?.title ?? "";
    fields[`section_${n}_body`] = s ? sectionBody(s) : "";
  }

  // Her summary is three columns, one line a row: each Fee, then the Sections already settled
  // as "Arrangements", noting those still open ("*excluding any table arrangements"). The
  // columns are separate text boxes, so each is the same number of lines. The total waits
  // until every choice is made.
  const open = totals.undecided.length > 0;
  fields.summary_items = [...p.fees.map((f) => f.label), "Arrangements"].join("\n");
  fields.summary_prices = [...p.fees.map((f) => pounds(f.pricePence)), pounds(totals.sectionsPence)].join("\n");
  fields.summary_notes = open ? "\n".repeat(p.fees.length) + `*excluding ${totals.undecided.join(", ")}` : "";
  fields.total = open ? "TBC" : pounds(totals.totalPence);
  fields.payment_terms = [
    `* A deposit of ${p.depositPercent}% is payable to secure your booking`,
    p.date ? `* The remaining balance would be due on or before ${dateWords(addMonths(p.date, -1))}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return { fields, leftOut: p.sections.slice(CANVA_SECTION_SLOTS).map((s) => s.title) };
}

/**
 * A Section as her pages set it, in one text box: its description, then each Option's words and
 * price, a blank line between each. Once the couple has chosen, only the chosen Option is shown.
 * Autofill gives a box one style, so the prices are no longer bold.
 */
function sectionBody(s: ProposalSection): string {
  const options = s.options.length > 1 && s.chosen != null && s.options[s.chosen] ? [s.options[s.chosen]!] : s.options;
  return [plainText(s.description), ...options.flatMap((o) => [plainText(o.description), optionPriceWords(o)])].filter(Boolean).join("\n\n");
}

/** "Janine & Alex" to its two names for the cover; one name stays one. */
export function splitNames(names: string): string[] {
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

/** An option's price as her proposals write it: "£300", or "£90 (10 at £9 each)" when priced per unit. */
export function optionPriceWords(o: ProposalOption): string {
  return o.quantity ? `${pounds(optionPrice(o))} (${o.quantity} at ${pounds(o.pricePence)} each)` : pounds(o.pricePence);
}

/** "7th November 2027", or "7th November, 2027" as her cover writes it. */
export function dateWords(d: IsoDate, comma = false): string {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
  return `${day}${ordinal(day)} ${month}${comma ? "," : ""} ${y}`;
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

/** The new design's name in her Canva, as she names them: "Janine 7th November 2027". */
export function canvaDesignTitle(names: string | null, date: IsoDate | null): string {
  return [names?.trim() || "Proposal", date ? dateWords(date) : ""].filter(Boolean).join(" ").slice(0, 255);
}

/** A Proposal keeps one Canva design: a new copy is only made once the old link is cleared. */
export function checkCanvaCopy(canvaUrl: string | null): void {
  if (canvaUrl) refuse("This proposal already has a Canva design. Clear its link first to make a new copy.");
}

/** Canva's sign-in lasts a few hours: renew it when it has less than five minutes left. */
export const canvaSignInFresh = (expiresAt: number, now: number) => expiresAt - now > 5 * 60 * 1000;

/** Only the fields her template has: Canva skips others, but sending them hides a misnamed field. */
export function templateFieldsOnly(fields: Record<string, string>, known: readonly string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(fields).filter(([k]) => known.includes(k)));
}
