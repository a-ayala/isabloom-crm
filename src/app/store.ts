import type * as schema from "@/db/schema";

/**
 * The store port: everything the use cases need from a database, and nothing more.
 * Reads find rows by column values; writes are a list of changes committed together,
 * so a use case works out every change first (with the core's rules) and then commits once.
 *
 * Two adapters fill it: D1 through Drizzle for the app (src/adapters/d1.ts), and an
 * in-memory one for testing the use cases in Vitest (src/adapters/memory.ts).
 */
export interface Store {
  /** The rows of a table whose columns equal every value given. An array value matches any of its items. */
  find<K extends TableName>(table: K, where: Match<K>): Promise<Row<K>[]>;
  /** Every row of each named table, read together. */
  load<K extends TableName>(tables: readonly K[]): Promise<{ [N in K]: Row<N>[] }>;
  /** Make every change, in order, or none of them. Throws StoreClash when a unique value is already taken. */
  commit(changes: readonly Change[]): Promise<void>;
}

/** A write refused because a unique value (such as an Invoice number) is already taken. */
export class StoreClash extends Error {
  override name = "StoreClash";
}

/** The tables the use cases work with. Insights keeps its own (ADR 0004). */
export const TABLES = [
  "clients",
  "venues",
  "contracts",
  "jobs",
  "skippedVisits",
  "visitMoves",
  "contractPauses",
  "dayPlans",
  "invoices",
  "proposals",
  "quotes",
  "consultations",
  "settings",
  "timeOff",
] as const;
export type TableName = (typeof TABLES)[number];

type Schema = typeof schema;
export type Row<K extends TableName> = Schema[K]["$inferSelect"];
export type NewRow<K extends TableName> = Schema[K]["$inferInsert"];
export type Match<K extends TableName> = { [C in keyof Row<K>]?: Row<K>[C] | readonly Row<K>[C][] };

type ChangeOf<K extends TableName> =
  /** Add a row. With `unless`, nothing happens when a row with the same value in that column exists. */
  | { insert: K; row: NewRow<K>; unless?: keyof Row<K> & string }
  /** Add a row, or replace the one with the same value in `on`. */
  | { upsert: K; row: NewRow<K>; on: keyof Row<K> & string }
  | { update: K; where: Match<K>; set: Partial<NewRow<K>> }
  | { delete: K; where: Match<K> };
export type Change = { [K in TableName]: ChangeOf<K> }[TableName];

/** A new row's id, made before it is written so the use case can return it. */
export const newId = () => crypto.randomUUID();
