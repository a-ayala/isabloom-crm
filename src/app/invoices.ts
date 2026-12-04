import {
  changeInvoiceStatus,
  checkInvoiceAmount,
  checkWeddingInvoice,
  invoiceType,
  nextInvoiceNumber,
  refuse,
  type InvoiceKind,
  type IsoDate,
} from "@/core";
import { findCouple, one } from "./find";
import { newEntry, touched } from "./entries";
import type { Payments } from "./payments";
import type { PdfMaker } from "./pdf";
import type { Files } from "./photos";
import { newId, StoreClash, type Store } from "./store";

export type InvoiceValues =
  | { kind: Exclude<InvoiceKind, "wedding">; description: string; amountPence: number | null; dueOn: IsoDate | null }
  /** A Wedding invoice: its total, the Deposit inside it and when that is due, and `dueOn` for the balance. */
  | { kind: "wedding"; description: string; amountPence: number | null; depositPence: number | null; depositDueOn: IsoDate | null; dueOn: IsoDate | null };

/** Add a draft Invoice to a Couple, numbered next and labelled with the Couple's names. */
export async function createInvoice(store: Store, coupleId: string, values: InvoiceValues) {
  const w = await findCouple(store, coupleId);
  const amounts = values.kind === "wedding" ? checkWeddingInvoice(values.amountPence, values.depositPence) : { amountPence: checkInvoiceAmount(values.amountPence) };
  // Two Invoices made at once can take the same number; the second tries once more.
  for (let attempt = 0; ; attempt++) {
    const { invoices } = await store.load(["invoices"]);
    const id = newId();
    try {
      await store.commit([
        newEntry(id, coupleId, "invoice"),
        { insert: "invoices", row: { ...values, ...amounts, id, coupleId, label: w.names, number: nextInvoiceNumber(invoices.map((i) => i.number)), status: "draft" } },
      ]);
      return { id };
    } catch (e) {
      if (attempt > 0 || !(e instanceof StoreClash)) throw e;
    }
  }
}

const findInvoice = (store: Store, id: string, coupleId?: string) =>
  one(store, "invoices", { id, ...(coupleId ? { coupleId } : {}) }, "That invoice no longer exists.");

/**
 * Send a draft Invoice to the couple through the payments port, keeping Stripe's id for it.
 * A Wedding invoice is hers to send, so it is only marked sent.
 */
export async function sendInvoice(store: Store, payments: Payments, id: string, on: IsoDate, coupleId?: string) {
  const inv = await findInvoice(store, id, coupleId);
  const change = changeInvoiceStatus(inv, "sent", on);
  if (invoiceType(inv.kind) === "wedding") {
    await store.commit([touched(id), { update: "invoices", where: { id }, set: change }]);
    return { through: "her" as const };
  }
  const couple = await findCouple(store, inv.coupleId);
  const sent = await payments.send({
    number: inv.number,
    description: inv.description,
    amountPence: inv.amountPence,
    dueOn: inv.dueOn,
    billTo: { name: couple.payer || couple.names, email: couple.email },
  });
  await store.commit([touched(id), { update: "invoices", where: { id }, set: { ...change, ...sent } }]);
  return { through: "stripe" as const };
}

/**
 * Record an Invoice paid on a day: from Stripe (or the stand-in's "Simulate payment"), or by
 * hand when backfilling. Nothing else moves: the Couple stays in their Folder until she moves them.
 */
export async function recordPayment(store: Store, id: string, on: IsoDate, coupleId?: string) {
  const inv = await findInvoice(store, id, coupleId);
  await store.commit([touched(id), { update: "invoices", where: { id }, set: changeInvoiceStatus(inv, "paid", on) }]);
}

/** Record a Wedding invoice's Deposit paid on a day. The rest stays owed until she marks it paid. */
export async function recordDepositPayment(store: Store, id: string, on: IsoDate, coupleId?: string) {
  const inv = await findInvoice(store, id, coupleId);
  await store.commit([touched(id), { update: "invoices", where: { id }, set: changeInvoiceStatus(inv, "deposit_paid", on) }]);
}

export async function voidInvoice(store: Store, id: string, on: IsoDate, coupleId?: string) {
  const inv = await findInvoice(store, id, coupleId);
  if (inv.status === "void") refuse("That invoice is already void.");
  await store.commit([touched(id), { update: "invoices", where: { id }, set: changeInvoiceStatus(inv, "void", on) }]);
}

/**
 * Make a Wedding invoice's PDF from its print page, keep it in R2 and attach it to the invoice,
 * replacing the last one. If the browser can't make it, the last one stays. `page` is the print
 * page's address and the Florist's sign-in, which the browser needs to open it.
 */
export async function makeInvoicePdf(
  store: Store,
  files: Files,
  maker: PdfMaker,
  id: string,
  page: { url: string; signIn: readonly { name: string; value: string }[] },
  now: string,
  coupleId?: string,
) {
  const inv = await findInvoice(store, id, coupleId);
  if (invoiceType(inv.kind) !== "wedding") refuse("Only a wedding invoice is made into a PDF here. Stripe makes its own.");
  let pdf: ArrayBuffer;
  try {
    pdf = await maker.pdf(page.url, page.signIn);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return refuse("The PDF couldn't be made just now. Nothing has changed; try again in a minute.");
  }
  const key = `invoices/${id}/${now.replace(/[^0-9]/g, "")}.pdf`;
  await files.put(key, pdf, "application/pdf");
  await store.commit([touched(id), { update: "invoices", where: { id }, set: { pdfKey: key, pdfMadeAt: now } }]);
  if (inv.pdfKey && inv.pdfKey !== key) await files.delete(inv.pdfKey);
  return { key };
}
