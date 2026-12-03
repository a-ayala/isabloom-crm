import { refuse } from "@/core";
import type { Match, Row, Store, TableName } from "./store";

/** The one row matching, or a Refusal saying it has gone (such as "That job no longer exists."). */
export async function one<K extends TableName>(store: Store, table: K, where: Match<K>, gone: string): Promise<Row<K>> {
  const [row] = await store.find(table, where);
  return row ?? refuse(gone);
}

export const findClient = (store: Store, id: string) => one(store, "clients", { id }, "That client no longer exists.");
export const findJob = (store: Store, id: string) => one(store, "jobs", { id }, "That job no longer exists.");
/** A Contract read the way the Pipeline rules read it. */
export const findContract = async (store: Store, id: string) => ({
  ...(await one(store, "contracts", { id }, "That contract no longer exists.")),
  type: "contract" as const,
});
