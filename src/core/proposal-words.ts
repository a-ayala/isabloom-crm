import type { IsoDate } from "./dates";
import { optionPrice, type ProposalOption } from "./proposal";

/** How her proposals write names, prices and dates, for the Proposal pages. */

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

/** The editor's rich text as plain text: paragraphs kept, list items as bullets. */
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
