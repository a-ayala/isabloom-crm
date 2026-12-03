import { getTableColumns, is, SQL } from "drizzle-orm";
import { getTableConfig, type SQLiteColumn, type SQLiteTable } from "drizzle-orm/sqlite-core";
import * as schema from "@/db/schema";
import { StoreClash, TABLES, type Change, type Match, type Store, type TableName } from "@/app/store";

type Rec = Record<string, unknown>;
type Tables = Record<TableName, Rec[]>;

/**
 * The store in memory, for testing use cases in Vitest. It reads the same Drizzle schema as
 * D1, so new rows get the same defaults and unique keys are refused the same way.
 */
export function memoryStore(): Store {
  let state = Object.fromEntries(TABLES.map((n) => [n, []])) as unknown as Tables;
  // Timestamps that always move on, so rows made in the same millisecond still sort in order.
  let clock = Date.parse("2026-01-01T00:00:00Z");
  const now = () => new Date((clock += 1000)).toISOString();

  const fill = (name: TableName, row: Rec): Rec => {
    const out: Rec = {};
    for (const [key, c] of Object.entries(getTableColumns(schema[name] as SQLiteTable)) as [string, SQLiteColumn][]) {
      const given = row[key];
      if (given !== undefined) out[key] = structuredClone(given);
      else if (c.defaultFn) out[key] = c.defaultFn();
      else if (is(c.default, SQL)) out[key] = now();
      else out[key] = c.default !== undefined ? structuredClone(c.default) : null;
    }
    return out;
  };

  const matches = (row: Rec, where: Rec) =>
    Object.entries(where).every(([k, v]) => v === undefined || (Array.isArray(v) ? v.includes(row[k]) : row[k] === (v ?? null)));

  const narrowed = (where: Rec) => {
    if (!Object.values(where).some((v) => v !== undefined)) throw new Error("A change must say which rows it is for.");
    return where;
  };

  /** Each set of columns that must be unique in a table: its primary key, unique columns and unique indexes. */
  const uniqueKeys = (name: TableName): string[][] => {
    const t = schema[name] as SQLiteTable;
    const cfg = getTableConfig(t);
    const byDbName = new Map(Object.entries(getTableColumns(t)).map(([k, c]) => [c.name, k]));
    const keys = (cols: { name: string }[]) => cols.map((c) => byDbName.get(c.name)!);
    return [
      ...cfg.columns.filter((c) => c.primary || c.isUnique).map((c) => keys([c])),
      ...cfg.primaryKeys.map((pk) => keys(pk.columns)),
      ...cfg.indexes.filter((i) => i.config.unique).map((i) => keys(i.config.columns as { name: string }[])),
    ];
  };

  const checkUnique = (name: TableName, rows: Rec[]) => {
    for (const key of uniqueKeys(name)) {
      const seen = new Set<string>();
      for (const r of rows) {
        const values = key.map((k) => r[k]);
        if (values.some((v) => v == null)) continue;
        const id = JSON.stringify(values);
        if (seen.has(id)) throw new StoreClash(`${name}.${key.join("+")} is already taken.`);
        seen.add(id);
      }
    }
  };

  const apply = (s: Tables, change: Change) => {
    if ("insert" in change) {
      const rows = s[change.insert];
      const row = change.row as Rec;
      if (change.unless && rows.some((r) => r[change.unless!] === row[change.unless!])) return;
      rows.push(fill(change.insert, row));
      checkUnique(change.insert, rows);
    } else if ("upsert" in change) {
      const rows = s[change.upsert];
      const row = change.row as Rec;
      const i = rows.findIndex((r) => r[change.on] === row[change.on]);
      if (i >= 0) rows[i] = { ...rows[i], ...structuredClone(row) };
      else rows.push(fill(change.upsert, row));
    } else if ("update" in change) {
      const where = narrowed(change.where as Rec);
      const rows = s[change.update];
      for (let i = 0; i < rows.length; i++) if (matches(rows[i]!, where)) rows[i] = { ...rows[i], ...structuredClone(change.set as Rec) };
      checkUnique(change.update, rows);
    } else {
      const where = narrowed(change.where as Rec);
      s[change.delete] = s[change.delete].filter((r) => !matches(r, where));
    }
  };

  return {
    async find(name, where) {
      return structuredClone(state[name].filter((r) => matches(r, where as Match<TableName> as Rec))) as never;
    },
    async load(names) {
      return Object.fromEntries(names.map((n) => [n, structuredClone(state[n])])) as never;
    },
    async commit(changes) {
      // All or nothing: work on a copy and keep it only if every change goes in.
      const next = structuredClone(state);
      for (const c of changes) apply(next, c);
      state = next;
    },
  };
}
