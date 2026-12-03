import type { IsoDate } from "./dates";
import { refuse } from "./refusal";

/** One priced line of a Quote, such as "Christmas window display, £450". */
export interface QuoteLine {
  description: string;
  pricePence: number;
}

/**
 * Where a Quote stands. Replaced is never chosen: it is what an accepted Quote becomes when
 * another Quote for the same work is accepted, such as a revised one.
 */
export const QUOTE_STATUSES = ["draft", "sent", "accepted", "declined", "replaced"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
/** The statuses the Florist can set. */
export const QUOTE_CHOICES = ["draft", "sent", "accepted", "declined"] as const satisfies readonly QuoteStatus[];
export type QuoteChoice = (typeof QUOTE_CHOICES)[number];

export const quoteTotal = (lines: readonly QuoteLine[]) => lines.reduce((sum, l) => sum + l.pricePence, 0);

/**
 * What to save when a Quote's status is set: its status and sent date, and the other Quotes
 * for the same work to mark Replaced when this one is accepted. A Quote counts as sent on the
 * first day it reaches the Client. Accepting needs a price: the accepted total sets the work's
 * price (see `priceFromQuote`).
 */
export function quoteStatusChange(
  quote: { id: string; status: QuoteStatus; sentOn: IsoDate | null; lines: readonly QuoteLine[] },
  status: QuoteChoice,
  siblings: readonly { id: string; status: QuoteStatus }[],
  today: IsoDate,
): { status: QuoteStatus; sentOn: IsoDate | null; accepted: boolean; replaces: string[] } {
  if (quote.status === "replaced" && status !== "accepted") refuse("This quote was replaced by another. Accept it again to use it instead.");
  const accepted = status === "accepted" && quote.status !== "accepted";
  if (status === "accepted" && quoteTotal(quote.lines) <= 0) refuse("Add a priced line before accepting the quote.");
  return {
    status,
    sentOn: quote.sentOn ?? (status === "draft" ? null : today),
    accepted,
    replaces: accepted ? siblings.filter((s) => s.id !== quote.id && s.status === "accepted").map((s) => s.id) : [],
  };
}

/** Refuses removing the accepted Quote, which sets the price. Accept another first. */
export function checkQuoteRemovable(quote: { status: QuoteStatus }): void {
  if (quote.status === "accepted") refuse("This quote sets the price. Accept another before removing it.");
}
