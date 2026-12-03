import { z } from "astro/zod";
import { deleteQuote, updateQuote } from "@/app";
import { QUOTE_CHOICES } from "@/core";
import { money, today } from "@/lib/format";
import { store } from "@/lib/store";
import { choice, id, optional, required } from "./fields";
import { readQuoteLines } from "./quote-form";
import { formAction, ownerPage, rawFormAction, readFields } from "./run";

const quoteFields = z.object({
  quoteId: id(),
  title: required("Give the quote a title."),
  notes: optional(),
  status: choice(QUOTE_CHOICES, { fallback: "draft" }),
});

export const quotes = {
  /** The quote editor posts numbered lines (l0_desc, l0_price…), so it is read from the raw form. */
  save: rawFormAction(async (f) => {
    const { quoteId, ...values } = readFields(quoteFields, f);
    const saved = await updateQuote(store(), quoteId, { ...values, lines: readQuoteLines(f) }, today());
    return { notice: saved.pricePence != null ? `Quote accepted. The price is now ${money(saved.pricePence)}.` : "Quote saved." };
  }),
  remove: formAction(z.object({ quoteId: id() }), async ({ quoteId }) => ({
    to: ownerPage(await deleteQuote(store(), quoteId)),
    notice: "Quote removed.",
  })),
};
