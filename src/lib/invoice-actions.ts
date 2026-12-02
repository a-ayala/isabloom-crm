import { addDays } from "@/core";
import { setInvoiceStatus } from "./data";
import { str } from "./forms";
import { today } from "./format";

/** Handles the Mark sent / Mark paid / Void buttons. Returns a notice, or null if the post wasn't one of them. */
export async function invoiceStatusAction(f: FormData): Promise<string | null> {
  const intent = str(f, "intent");
  const id = str(f, "invoiceId");
  const t = today();
  if (intent === "invoice-sent") {
    await setInvoiceStatus(id, "sent", t);
    return "Invoice marked sent. Stripe sending comes in a later version.";
  }
  if (intent === "invoice-paid") {
    await setInvoiceStatus(id, "paid", t);
    return "Invoice marked paid.";
  }
  if (intent === "invoice-void") {
    await setInvoiceStatus(id, "void", t);
    return "Invoice voided.";
  }
  return null;
}

export const defaultDue = () => addDays(today(), 14);
