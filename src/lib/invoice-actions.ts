import { addDays, type InvoiceStatus } from "@/core";
import { setInvoiceStatus, type Owner } from "./data";
import { str } from "./forms";
import { today } from "./format";

const NOTICE: Record<Exclude<InvoiceStatus, "draft">, string> = {
  sent: "Invoice marked sent.",
  paid: "Invoice marked paid.",
  void: "Invoice voided.",
};

/**
 * Handles an invoice-<status> button from an Invoice row. The business logic decides whether
 * the change is allowed. From a Job's or Contract's page, pass it so only its own Invoices can change.
 * Returns a notice, or null if the post wasn't one of these buttons.
 */
export async function invoiceStatusAction(f: FormData, owner?: Owner): Promise<string | null> {
  const to = /^invoice-(sent|paid|void)$/.exec(str(f, "intent"))?.[1] as keyof typeof NOTICE | undefined;
  if (!to) return null;
  await setInvoiceStatus(str(f, "invoiceId"), to, today(), owner);
  return NOTICE[to];
}

export const defaultDue = () => addDays(today(), 14);
