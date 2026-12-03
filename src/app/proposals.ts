import { findCouple, one } from "./find";
import { newEntry, touched } from "./entries";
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
