import { refuse } from "@/core";
import type { Match, Row, Store, TableName } from "./store";

/** The one row matching, or a Refusal saying it has gone (such as "That wedding no longer exists."). */
export async function one<K extends TableName>(store: Store, table: K, where: Match<K>, gone: string): Promise<Row<K>> {
  const [row] = await store.find(table, where);
  return row ?? refuse(gone);
}

export const findClient = (store: Store, id: string) => one(store, "clients", { id }, "That client no longer exists.");
export const findEnquiry = (store: Store, id: string) => one(store, "enquiries", { id }, "That enquiry no longer exists.");
export const findWedding = (store: Store, id: string) => one(store, "weddings", { id }, "That wedding no longer exists.");
