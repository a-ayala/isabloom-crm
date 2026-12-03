import { checkQuoteRemovable, checkTakesQuote, quoteStatusChange, quoteTotal, type IsoDate, type QuoteChoice, type QuoteLine } from "@/core";
import type { Owner, Quote } from "./book";
import { findContract, findJob, one } from "./find";
import { newId, type Store } from "./store";

/** The Job or Contract a Quote, Invoice or Consultation is for, read the way the Pipeline rules read it. */
export const findOwner = (store: Store, owner: Owner) =>
  "jobId" in owner ? findJob(store, owner.jobId) : findContract(store, owner.contractId);

const quoteOwner = (q: Quote): Owner => (q.jobId ? { jobId: q.jobId } : { contractId: q.contractId! });

export const findQuote = (store: Store, id: string) => one(store, "quotes", { id }, "That quote no longer exists.");

/** Start a Quote for a Job or Contract, numbered after the ones it has. */
export async function createQuote(store: Store, owner: Owner) {
  checkTakesQuote(await findOwner(store, owner));
  const n = (await store.find("quotes", owner)).length;
  const id = newId();
  await store.commit([{ insert: "quotes", row: { ...owner, id, title: n ? `Quote ${n + 1}` : "Quote" } }]);
  return { id };
}

/**
 * Save a Quote. The business logic dates it sent when it first reaches the Client; the save
 * that accepts it sets the price (a Job's value, a Contract's price per Visit) to its total, and
 * marks any Quote accepted before it Replaced. Returns the price set, or null when it was left alone.
 */
export async function updateQuote(
  store: Store,
  id: string,
  values: { title: string; lines: QuoteLine[]; notes: string | null; status: QuoteChoice },
  today: IsoDate,
): Promise<{ accepted: boolean; pricePence: number | null }> {
  const quote = await findQuote(store, id);
  const owner = quoteOwner(quote);
  const siblings = await store.find("quotes", owner);
  const { accepted, replaces, ...change } = quoteStatusChange({ ...quote, lines: values.lines }, values.status, siblings, today);
  const pricePence = accepted ? quoteTotal(values.lines) : null;
  await store.commit([
    { update: "quotes", where: { id }, set: { ...values, ...change } },
    ...(replaces.length ? [{ update: "quotes" as const, where: { id: replaces }, set: { status: "replaced" as const } }] : []),
    ...(pricePence == null
      ? []
      : "jobId" in owner
        ? [{ update: "jobs" as const, where: { id: owner.jobId }, set: { valuePence: pricePence } }]
        : [{ update: "contracts" as const, where: { id: owner.contractId }, set: { perVisitPence: pricePence } }]),
  ]);
  return { accepted, pricePence };
}

/** Remove a Quote that doesn't set the price. Returns whose it was. */
export async function deleteQuote(store: Store, id: string): Promise<Owner> {
  const quote = await findQuote(store, id);
  checkQuoteRemovable(quote);
  await store.commit([{ delete: "quotes", where: { id } }]);
  return quoteOwner(quote);
}
