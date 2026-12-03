import { checkArchive, type IsoDate } from "@/core";
import { findClient } from "./find";
import { newId, type NewRow, type Store } from "./store";

export type ClientValues = Omit<NewRow<"clients">, "id" | "archivedOn" | "createdAt">;

export async function createClient(store: Store, values: ClientValues) {
  const id = newId();
  await store.commit([{ insert: "clients", row: { ...values, id } }]);
  return { id };
}

export async function updateClient(store: Store, id: string, values: Partial<ClientValues>) {
  await findClient(store, id);
  await store.commit([{ update: "clients", where: { id }, set: values }]);
}

/** Archives a Client, and with them their Weddings. Refused while any of their Invoices is outstanding. */
export async function archiveClient(store: Store, id: string, on: IsoDate) {
  await findClient(store, id);
  const weddings = await store.find("weddings", { clientId: id });
  checkArchive("client", await store.find("invoices", { weddingId: weddings.map((w) => w.id) }));
  await store.commit([{ update: "clients", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreClient(store: Store, id: string) {
  await store.commit([{ update: "clients", where: { id }, set: { archivedOn: null } }]);
}
