import type { IsoDate } from "@/core";
import { findCouple, one } from "./find";
import { newPaper, touched } from "./papers";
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
  // A second click can race the first: the unique index keeps one, both get it, and the other's Paper goes.
  const id = newId();
  await store.commit([newPaper(id, coupleId, "proposal"), { insert: "proposals", row: { id, coupleId, names: w.names, date: w.date, venue: venue?.name ?? null }, unless: "coupleId" }]);
  const kept = await one(store, "proposals", { coupleId }, "That proposal no longer exists.");
  if (kept.id !== id) await store.commit([{ delete: "papers", where: { id } }]);
  return { id: kept.id };
}

/** Save a Proposal as it stands. It is never locked: the Couple's Value is always its total. */
export async function updateProposal(store: Store, id: string, values: Omit<Partial<NewRow<"proposals">>, "id" | "coupleId" | "sentOn">) {
  await one(store, "proposals", { id }, "That proposal no longer exists.");
  await store.commit([touched(id), { update: "proposals", where: { id }, set: values }]);
}

/** Note the day the Proposal was sent to the couple. */
export async function markProposalSent(store: Store, id: string, on: IsoDate) {
  await one(store, "proposals", { id }, "That proposal no longer exists.");
  await store.commit([touched(id), { update: "proposals", where: { id }, set: { sentOn: on } }]);
}
