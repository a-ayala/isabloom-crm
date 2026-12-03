import { and, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import * as schema from "@/db/schema";
import { StoreClash, type Change, type Match, type Store, type TableName } from "@/app/store";

type AnyTable = SQLiteTable & Record<string, SQLiteColumn>;
const table = (name: TableName) => schema[name] as unknown as AnyTable;

/** The condition matching every given column; an array matches any of its values, an empty one nothing. */
function whereOf(t: AnyTable, match: Match<TableName>): SQL | undefined {
  const parts = Object.entries(match)
    .filter(([, v]) => v !== undefined)
    .map(([column, v]) => {
      const c = t[column];
      if (!c) throw new Error(`No column ${column}.`);
      if (Array.isArray(v)) return v.length ? inArray(c, v) : sql`0`;
      return v === null ? isNull(c) : eq(c, v);
    });
  return and(...parts);
}

/** A write must name the rows it changes, so a slip can't change a whole table. */
function narrowed(t: AnyTable, match: Match<TableName>): SQL {
  return whereOf(t, match) ?? (() => { throw new Error("A change must say which rows it is for."); })();
}

const isUniqueClash = (e: unknown) => /UNIQUE constraint failed/i.test(String((e as { cause?: unknown })?.cause ?? "") + String(e));

/** The store on Cloudflare D1, through Drizzle. Writes go in one batch, which D1 runs as a transaction. */
export function d1Store(binding: D1Database): Store {
  const d = drizzle(binding, { schema });

  const query = (change: Change) => {
    if ("insert" in change) {
      const t = table(change.insert);
      const q = d.insert(t).values(change.row as never);
      return change.unless ? q.onConflictDoNothing({ target: t[change.unless]! }) : q;
    }
    if ("upsert" in change) {
      const t = table(change.upsert);
      const { [change.on]: _key, ...set } = change.row as Record<string, unknown>;
      return d.insert(t).values(change.row as never).onConflictDoUpdate({ target: t[change.on]!, set });
    }
    if ("update" in change) {
      const t = table(change.update);
      return d.update(t).set(change.set as never).where(narrowed(t, change.where as Match<TableName>));
    }
    const t = table(change.delete);
    return d.delete(t).where(narrowed(t, change.where as Match<TableName>));
  };

  return {
    async find(name, where) {
      const t = table(name);
      return (await d.select().from(t).where(whereOf(t, where as Match<TableName>))) as never;
    },
    async load(names) {
      if (!names.length) return {} as never;
      const rows = await d.batch(names.map((n) => d.select().from(table(n))) as [never, ...never[]]);
      return Object.fromEntries(names.map((n, i) => [n, rows[i]])) as never;
    },
    async commit(changes) {
      if (!changes.length) return;
      try {
        await d.batch(changes.map(query) as [never, ...never[]]);
      } catch (e) {
        if (isUniqueClash(e)) throw new StoreClash("That value is already taken.", { cause: e });
        throw e;
      }
    },
  };
}
