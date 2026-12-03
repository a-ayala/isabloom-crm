import { newConsultation, refuse, type ConsultationMode, type IsoDate } from "@/core";
import type { Owner } from "./book";
import { findContract, findJob } from "./find";
import { findOwner } from "./quotes";
import type { Store } from "./store";

export type ConsultationInput = { mode: ConsultationMode; date: IsoDate | null; time: string; title: string; notes: string | null };

/** Add a Consultation. The business logic checks its date and time, and that its Job or Contract is the Client's own. */
export async function createConsultation(
  store: Store,
  input: ConsultationInput & { clientId: string; jobId?: string | null | undefined; contractId?: string | null | undefined },
) {
  const { jobId, contractId, ...rest } = input;
  const job = jobId ? await findJob(store, jobId) : null;
  const contract = contractId ? await findContract(store, contractId) : null;
  await store.commit([{ insert: "consultations", row: newConsultation({ ...rest, job, contract }) }]);
}

/** Adds a Consultation to a Job or Contract, for its own Client. */
export async function addConsultation(store: Store, owner: Owner, input: ConsultationInput) {
  const work = await findOwner(store, owner);
  await createConsultation(store, { ...input, clientId: work.clientId, ...owner });
}

/** Change a Consultation, keeping who and what it is for. With an owner, only one of that Job or Contract can change. */
export async function updateConsultation(store: Store, id: string, input: ConsultationInput, owner?: Owner) {
  const [c] = await store.find("consultations", { id, ...owner });
  if (!c) refuse("That consultation no longer exists.");
  const job = c.jobId ? await findJob(store, c.jobId) : null;
  const contract = c.contractId ? await findContract(store, c.contractId) : null;
  await store.commit([{ update: "consultations", where: { id }, set: newConsultation({ ...input, clientId: c.clientId, job, contract }) }]);
}

/** Remove a Consultation, given whose it is (a Client, Job or Contract) so a stale page can't remove another's. */
export async function deleteConsultation(store: Store, id: string, of: { clientId: string } | Owner) {
  await store.commit([{ delete: "consultations", where: { id, ...of } }]);
}
