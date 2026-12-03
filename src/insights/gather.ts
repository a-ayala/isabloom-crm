/**
 * Insights context, I/O part. Run weekly by the Worker's cron (src/worker.ts): reads the
 * book, and stores one snapshot of facts per booked Wedding for the day. Running twice on
 * the same day replaces that day's snapshot, so a re-run is safe.
 */
import { sql } from "drizzle-orm";
import type { IsoDate } from "../core";
import * as t from "../db/schema";
import { db } from "../lib/db";
import { loadBook } from "../app";
import { store } from "../lib/store";
import { bookedWeddingFacts, takesSnapshot } from "./facts";

export async function gatherInsights(today: IsoDate): Promise<{ snapshots: number }> {
  const d = db();
  const book = await loadBook(store());
  const seen = new Set(
    (await d.selectDistinct({ weddingId: t.insightSnapshots.weddingId }).from(t.insightSnapshots)).map((r) => r.weddingId),
  );
  const rows = book.weddings
    .filter((w) => takesSnapshot(w, today, seen.has(w.id)))
    .map((w) => ({
      kind: "booked_wedding" as const,
      weddingId: w.id,
      takenOn: today,
      data: {
        ...bookedWeddingFacts({
          wedding: w,
          invoices: book.invoices.filter((i) => i.weddingId === w.id),
          proposal: book.proposals.find((p) => p.weddingId === w.id) ?? null,
        }),
      },
    }));
  for (const row of rows) {
    await d
      .insert(t.insightSnapshots)
      .values(row)
      .onConflictDoUpdate({
        target: [t.insightSnapshots.weddingId, t.insightSnapshots.kind, t.insightSnapshots.takenOn],
        set: { data: sql`excluded.data` },
      });
  }
  return { snapshots: rows.length };
}

/** What has been gathered so far, for the Settings page. */
export async function insightsSummary(): Promise<{ snapshots: number; weddings: number; lastTakenOn: IsoDate | null }> {
  const [row] = await db()
    .select({
      snapshots: sql<number>`count(*)`,
      weddings: sql<number>`count(distinct ${t.insightSnapshots.weddingId})`,
      lastTakenOn: sql<string | null>`max(${t.insightSnapshots.takenOn})`,
    })
    .from(t.insightSnapshots);
  return { snapshots: row?.snapshots ?? 0, weddings: row?.weddings ?? 0, lastTakenOn: row?.lastTakenOn ?? null };
}
