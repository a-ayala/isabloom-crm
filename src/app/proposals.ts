import { findCouple, one } from "./find";
import { newEntry, touched } from "./entries";
import { refuse } from "@/core";
import type { PdfMaker } from "./pdf";
import type { Files } from "./photos";
import { newId, type NewRow, type Store } from "./store";

/**
 * Start a Couple's Proposal, taking its headline (names, date, venue) from the Couple.
 * A Couple has one Proposal, a living document, so an existing one is returned instead.
 */
export async function createProposal(store: Store, coupleId: string) {
  const w = await findCouple(store, coupleId);
  const [existing] = await store.find("proposals", { coupleId });
  if (existing) return { id: existing.id };
  const [venue] = w.venueId ? await store.find("venues", { id: w.venueId }) : [];
  // A second click can race the first: the unique index keeps one, both get it, and the other's Entry goes.
  const id = newId();
  await store.commit([newEntry(id, coupleId, "proposal"), { insert: "proposals", row: { id, coupleId, names: w.names, date: w.date, venue: venue?.name ?? null }, unless: "coupleId" }]);
  const kept = await one(store, "proposals", { coupleId }, "That proposal no longer exists.");
  if (kept.id !== id) await store.commit([{ delete: "entries", where: { id } }]);
  return { id: kept.id };
}

/** Save a Proposal as it stands. It is never locked: the Couple's Value is always its total. */
export async function updateProposal(store: Store, id: string, values: Omit<Partial<NewRow<"proposals">>, "id" | "coupleId">) {
  await one(store, "proposals", { id }, "That proposal no longer exists.");
  await store.commit([touched(id), { update: "proposals", where: { id }, set: values }]);
}

/**
 * Make the PDF of a Proposal's pages and attach it to the Proposal, replacing the last one.
 * `pageUrl` is the Proposal pages' address, and `signIn` the Florist's sign-in, which the
 * browser needs to open it. `now` is when it was made.
 */
export async function makeProposalPdf(
  store: Store,
  files: Files,
  maker: PdfMaker,
  id: string,
  page: { url: string; signIn: readonly { name: string; value: string }[] },
  now: string,
) {
  const proposal = await one(store, "proposals", { id }, "That proposal no longer exists.");
  let pdf: ArrayBuffer;
  try {
    pdf = await maker.pdf(page.url, page.signIn);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return refuse("The PDF couldn't be made just now. Nothing has changed; try again in a minute.");
  }
  const key = `proposals/${id}/${now.replace(/[^0-9]/g, "")}.pdf`;
  await files.put(key, pdf, "application/pdf");
  await store.commit([touched(id), { update: "proposals", where: { id }, set: { pdfKey: key, pdfMadeAt: now } }]);
  if (proposal.pdfKey && proposal.pdfKey !== key) await files.delete(proposal.pdfKey);
  return { key };
}
