import { checkArchive, type IsoDate } from "@/core";
import { findClient } from "./find";
import { newId, type NewRow, type Store } from "./store";

export async function createClient(store: Store, values: Omit<NewRow<"clients">, "id">) {
  const id = newId();
  await store.commit([{ insert: "clients", row: { ...values, id } }]);
  return { id };
}

export async function updateClient(store: Store, id: string, values: Partial<Omit<NewRow<"clients">, "id">>) {
  await store.commit([{ update: "clients", where: { id }, set: values }]);
}

/** Archives a Client, and with them all their Contracts and Jobs. Refused while any of their Invoices is outstanding. */
export async function archiveClient(store: Store, id: string, on: IsoDate) {
  await findClient(store, id);
  const [jobs, contracts] = await Promise.all([store.find("jobs", { clientId: id }), store.find("contracts", { clientId: id })]);
  const [ofJobs, ofContracts] = await Promise.all([
    store.find("invoices", { jobId: jobs.map((j) => j.id) }),
    store.find("invoices", { contractId: contracts.map((k) => k.id) }),
  ]);
  checkArchive("client", [...ofJobs, ...ofContracts]);
  await store.commit([{ update: "clients", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreClient(store: Store, id: string) {
  await store.commit([{ update: "clients", where: { id }, set: { archivedOn: null } }]);
}
