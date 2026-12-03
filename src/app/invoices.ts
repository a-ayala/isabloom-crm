import {
  changeInvoiceStatus,
  checkInvoiceAmount,
  nextInvoiceNumber,
  refuse,
  stagePrompt,
  type InvoiceKind,
  type IsoDate,
  type StagePrompt,
} from "@/core";
import { findClient, findWedding, one } from "./find";
import { newPaper, touched } from "./papers";
import type { Payments } from "./payments";
import { newId, StoreClash, type Store } from "./store";

export type InvoiceValues = { kind: InvoiceKind; description: string; amountPence: number | null; dueOn: IsoDate | null };

/** Add a draft Invoice to a Wedding, numbered next and labelled with the Wedding's title. */
export async function createInvoice(store: Store, weddingId: string, values: InvoiceValues) {
  const w = await findWedding(store, weddingId);
  const amountPence = checkInvoiceAmount(values.amountPence);
  // Two Invoices made at once can take the same number; the second tries once more.
  for (let attempt = 0; ; attempt++) {
    const { invoices } = await store.load(["invoices"]);
    const id = newId();
    try {
      await store.commit([
        newPaper(id, weddingId, "invoice"),
        { insert: "invoices", row: { ...values, amountPence, id, weddingId, label: w.title, number: nextInvoiceNumber(invoices.map((i) => i.number)), status: "draft" } },
      ]);
      return { id };
    } catch (e) {
      if (attempt > 0 || !(e instanceof StoreClash)) throw e;
    }
  }
}

const findInvoice = (store: Store, id: string, weddingId?: string) =>
  one(store, "invoices", { id, ...(weddingId ? { weddingId } : {}) }, "That invoice no longer exists.");

/** Send a draft Invoice to the couple through the payments port, keeping Stripe's id for it. */
export async function sendInvoice(store: Store, payments: Payments, id: string, on: IsoDate, weddingId?: string) {
  const inv = await findInvoice(store, id, weddingId);
  const change = changeInvoiceStatus(inv, "sent", on);
  const client = await findClient(store, (await findWedding(store, inv.weddingId)).clientId);
  const sent = await payments.send({
    number: inv.number,
    description: inv.description,
    amountPence: inv.amountPence,
    dueOn: inv.dueOn,
    client: { name: client.name, email: client.email },
  });
  await store.commit([touched(id), { update: "invoices", where: { id }, set: { ...change, ...sent } }]);
}

/**
 * Record an Invoice paid on a day: from Stripe (or the stand-in's "Simulate payment"), or by
 * hand when backfilling. Asks whether to move the Wedding on: to Booked after a Deposit, to
 * Done after the Final balance once the day has passed.
 */
export async function recordPayment(store: Store, id: string, on: IsoDate, today: IsoDate, weddingId?: string): Promise<{ weddingId: string; prompt: StagePrompt | null }> {
  const inv = await findInvoice(store, id, weddingId);
  await store.commit([touched(id), { update: "invoices", where: { id }, set: changeInvoiceStatus(inv, "paid", on) }]);
  const w = await findWedding(store, inv.weddingId);
  const after = inv.kind === "deposit" ? "deposit_paid" : inv.kind === "final" ? "final_paid" : null;
  return { weddingId: w.id, prompt: after ? stagePrompt(after, w, today) : null };
}

export async function voidInvoice(store: Store, id: string, on: IsoDate, weddingId?: string) {
  const inv = await findInvoice(store, id, weddingId);
  if (inv.status === "void") refuse("That invoice is already void.");
  await store.commit([touched(id), { update: "invoices", where: { id }, set: changeInvoiceStatus(inv, "void", on) }]);
}
