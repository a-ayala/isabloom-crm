import { refuse } from "@/core";
import type { Match, Row, Store, TableName } from "./store";

/** The one row matching, or a Refusal saying it has gone (such as "That couple no longer exists."). */
export async function one<K extends TableName>(store: Store, table: K, where: Match<K>, gone: string): Promise<Row<K>> {
  const [row] = await store.find(table, where);
  return row ?? refuse(gone);
}

export const findCouple = (store: Store, id: string) => one(store, "couples", { id }, "That couple no longer exists.");
