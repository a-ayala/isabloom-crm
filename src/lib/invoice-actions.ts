import { addDays, type InvoiceStatus } from "@/core";
import { setInvoiceStatus } from "./data";
import { str } from "./forms";
import { today } from "./format";

const NOTICE: Record<Exclude<InvoiceStatus, "draft">, string> = {
  sent: "Invoice marked sent.",
  paid: "Invoice marked paid.",
  void: "Invoice voided.",
};

/**
 * Handles an invoice-<status> button from an Invoice row. The business logic decides whether
 * the change is allowed. From a Job's page, pass its id so only that Job's Invoices can change.
 * Returns a notice, or null if the post wasn't one of these buttons.
 */
export async function invoiceStatusAction(f: FormData, jobId?: string): Promise<string | null> {
  const to = /^invoice-(sent|paid|void)$/.exec(str(f, "intent"))?.[1] as keyof typeof NOTICE | undefined;
  if (!to) return null;
  await setInvoiceStatus(str(f, "invoiceId"), to, today(), jobId);
  return NOTICE[to];
}

export const defaultDue = () => addDays(today(), 14);
