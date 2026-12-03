import { checkTakesProposal, DEFAULT_DEPOSIT_PERCENT, proposalStatusChange, readSections, valueOnSave, type IsoDate, type ProposalStatus } from "@/core";
import { findClient, findJob, one } from "./find";
import { newId, type NewRow, type Store } from "./store";

/**
 * Start a Wedding's Proposal, taking its headline (names, date, venue) from the Job and Client.
 * A Wedding has one Proposal, revised in place, so an existing one is returned instead.
 */
export async function createProposal(store: Store, jobId: string) {
  const job = await findJob(store, jobId);
  checkTakesProposal(job);
  const [existing] = await store.find("proposals", { jobId });
  if (existing) return { id: existing.id };
  const [client, [venue]] = await Promise.all([findClient(store, job.clientId), job.venueId ? store.find("venues", { id: job.venueId }) : []]);
  // A second click can race the first: the unique index keeps one, and both get it.
  await store.commit([
    { insert: "proposals", row: { id: newId(), jobId, names: client.name, date: job.date, venue: venue?.name ?? null }, unless: "jobId" },
  ]);
  return { id: (await one(store, "proposals", { jobId }, "That proposal no longer exists.")).id };
}

/**
 * Save a Proposal. The business logic dates it sent when it first reaches the Client, and the
 * save that accepts it sets the Wedding's value to the Proposal total.
 * Returns whether this save accepted it, and the value set (null when the value was left alone).
 */
export async function updateProposal(
  store: Store,
  id: string,
  values: Omit<Partial<NewRow<"proposals">>, "id" | "jobId" | "sentOn" | "status"> & { status: ProposalStatus },
  today: IsoDate,
): Promise<{ accepted: boolean; valuePence: number | null }> {
  const p = await one(store, "proposals", { id }, "That proposal no longer exists.");
  const merged = { ...p, ...values };
  const { accepted, ...change } = proposalStatusChange(p, values.status, today);
  const valuePence = valueOnSave(p.status, values.status, {
    sections: readSections(merged.sections),
    fees: merged.fees ?? [],
    depositPercent: merged.depositPercent ?? DEFAULT_DEPOSIT_PERCENT,
  });
  await store.commit([
    { update: "proposals", where: { id }, set: { ...values, ...change } },
    ...(valuePence == null ? [] : [{ update: "jobs" as const, where: { id: p.jobId }, set: { valuePence } }]),
  ]);
  return { accepted, valuePence };
}
