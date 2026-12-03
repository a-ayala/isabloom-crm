import { stagePrompt, type IsoDate, type StagePrompt } from "@/core";
import { findClient, findWedding, one } from "./find";
import { newPaper, touched } from "./papers";
import { newId, type NewRow, type Store } from "./store";

/**
 * Start a Wedding's Proposal, taking its headline (names, date, venue) from the Wedding.
 * A Wedding has one Proposal, a living document, so an existing one is returned instead.
 */
export async function createProposal(store: Store, weddingId: string) {
  const w = await findWedding(store, weddingId);
  const [existing] = await store.find("proposals", { weddingId });
  if (existing) return { id: existing.id };
  const [client, [venue]] = await Promise.all([findClient(store, w.clientId), w.venueId ? store.find("venues", { id: w.venueId }) : []]);
  // A second click can race the first: the unique index keeps one, both get it, and the other's Paper goes.
  const id = newId();
  await store.commit([newPaper(id, weddingId, "proposal"), { insert: "proposals", row: { id, weddingId, names: client.name, date: w.date, venue: venue?.name ?? null }, unless: "weddingId" }]);
  const kept = await one(store, "proposals", { weddingId }, "That proposal no longer exists.");
  if (kept.id !== id) await store.commit([{ delete: "papers", where: { id } }]);
  return { id: kept.id };
}

/** Save a Proposal as it stands. It is never locked: the Wedding's Value is always its total. */
export async function updateProposal(store: Store, id: string, values: Omit<Partial<NewRow<"proposals">>, "id" | "weddingId" | "sentOn">) {
  await one(store, "proposals", { id }, "That proposal no longer exists.");
  await store.commit([touched(id), { update: "proposals", where: { id }, set: values }]);
}

/** Note the day the Proposal was sent to the couple, and ask whether to move the Wedding to Proposal. */
export async function markProposalSent(store: Store, id: string, on: IsoDate): Promise<{ weddingId: string; prompt: StagePrompt | null }> {
  const p = await one(store, "proposals", { id }, "That proposal no longer exists.");
  const w = await findWedding(store, p.weddingId);
  await store.commit([touched(id), { update: "proposals", where: { id }, set: { sentOn: on } }]);
  return { weddingId: w.id, prompt: stagePrompt("proposal_sent", w, on) };
}
