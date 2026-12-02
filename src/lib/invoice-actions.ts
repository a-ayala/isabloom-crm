import { addDays, type InvoiceStatus } from "@/core";
import { setInvoiceStatus } from "./data";
import { str } from "./forms";
import { today } from "./format";

const NOTICE: Record<InvoiceStatus, string> = {
  draft: "Invoice back to draft.",
  sent: "Invoice marked sent.",
  paid: "Invoice marked paid.",
  void: "Invoice voided.",
};

/**
 * Handles an invoice-<status> button from an Invoice row. The business logic decides whether
 * the change is allowed. Returns a notice, or null if the post wasn't one of these buttons.
 */
export async function invoiceStatusAction(f: FormData): Promise<string | null> {
  const to = /^invoice-(draft|sent|paid|void)$/.exec(str(f, "intent"))?.[1] as InvoiceStatus | undefined;
  if (!to) return null;
  await setInvoiceStatus(str(f, "invoiceId"), to, today());
  return NOTICE[to];
}

export const defaultDue = () => addDays(today(), 14);
