/**
 * Insights context, I/O part. Run weekly by the Worker's cron (src/worker.ts): reads the
 * book, and stores one snapshot of facts per booked Couple for the day. Running twice on
 * the same day replaces that day's snapshot, so a re-run is safe.
 */
import { sql } from "drizzle-orm";
import type { IsoDate } from "../core";
import * as t from "../db/schema";
import { db } from "../lib/db";
import { loadBook } from "../app";
import { store } from "../lib/store";
import { bookedCoupleFacts, takesSnapshot } from "./facts";

export async function gatherInsights(today: IsoDate): Promise<{ snapshots: number }> {
  const d = db();
  const book = await loadBook(store());
  const seen = new Set(
    (await d.selectDistinct({ coupleId: t.insightSnapshots.coupleId }).from(t.insightSnapshots)).map((r) => r.coupleId),
  );
  const rows = book.couples
    .filter((w) => takesSnapshot(w, today, seen.has(w.id)))
    .map((w) => ({
      kind: "booked_wedding" as const,
      coupleId: w.id,
      takenOn: today,
      data: {
        ...bookedCoupleFacts({
          couple: w,
          invoices: book.invoices.filter((i) => i.coupleId === w.id),
          proposal: book.proposals.find((p) => p.coupleId === w.id) ?? null,
        }),
      },
    }));
  for (const row of rows) {
    await d
      .insert(t.insightSnapshots)
      .values(row)
      .onConflictDoUpdate({
        target: [t.insightSnapshots.coupleId, t.insightSnapshots.kind, t.insightSnapshots.takenOn],
        set: { data: sql`excluded.data` },
      });
  }
  return { snapshots: rows.length };
}

/** What has been gathered so far, for the Settings page. */
export async function insightsSummary(): Promise<{ snapshots: number; couples: number; lastTakenOn: IsoDate | null }> {
  const [row] = await db()
    .select({
      snapshots: sql<number>`count(*)`,
      couples: sql<number>`count(distinct ${t.insightSnapshots.coupleId})`,
      lastTakenOn: sql<string | null>`max(${t.insightSnapshots.takenOn})`,
    })
    .from(t.insightSnapshots);
  return { snapshots: row?.snapshots ?? 0, couples: row?.couples ?? 0, lastTakenOn: row?.lastTakenOn ?? null };
}
