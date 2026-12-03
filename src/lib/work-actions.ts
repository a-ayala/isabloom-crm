import { CONSULTATION_MODES, LOST_REASONS, type IsoDate, type LostReason } from "@/core";
import {
  addConsultation,
  createInvoice,
  createQuote,
  deleteConsultation,
  loseContract,
  loseJob,
  reopenContract,
  reopenJob,
  setContractStage,
  setStage,
  updateConsultation,
  type Owner,
} from "./data";
import { INVOICE_KIND_LABEL } from "./format";
import { isoDate, oneOf, optional, pence, str } from "./forms";
import { defaultDue, invoiceStatusAction } from "./invoice-actions";
import { fail } from "./page";

const consultationInput = (f: FormData) => ({
  mode: oneOf(f, "mode", CONSULTATION_MODES) ?? "video",
  date: isoDate(f, "date"),
  time: str(f, "time"),
  title: str(f, "title"),
  notes: optional(f, "notes"),
});

/**
 * The posts a Job's page and a Contract's page share: moving through the Pipeline, Invoices,
 * Quotes and Consultations. The business logic refuses anything the work doesn't take.
 * Returns where to go and what to say, or null if the post was none of these.
 */
export async function workAction(f: FormData, owner: Owner, today: IsoDate): Promise<{ to?: string; notice?: string } | null> {
  const status = await invoiceStatusAction(f, owner);
  if (status) return { notice: status };
  const isJob = "jobId" in owner;
  const id = isJob ? owner.jobId : owner.contractId;
  switch (str(f, "intent")) {
    case "stage":
      await (isJob ? setStage : setContractStage)(id, str(f, "stage"), today);
      return { notice: `Moved to ${str(f, "stage")}.` };
    case "lost": {
      const reason = oneOf(f, "reason", Object.keys(LOST_REASONS) as LostReason[]) ?? fail("Choose why it was lost.");
      await (isJob ? loseJob : loseContract)(id, reason, today);
      return { notice: "Marked as lost." };
    }
    case "reopen":
      await (isJob ? reopenJob : reopenContract)(id);
      return { notice: "Reopened." };
    case "invoice": {
      const kind = oneOf(f, "kind", ["deposit", "final", "monthly", "visit", "one_off"] as const) ?? fail("Choose an invoice type.");
      const amountPence = pence(f, "amount") ?? fail("Enter an amount in pounds, like 1200 or 1,200.50.");
      await createInvoice(
        owner,
        {
          kind,
          description: str(f, "description") || INVOICE_KIND_LABEL[kind],
          amountPence,
          dueOn: isoDate(f, "dueOn") ?? defaultDue(),
          period: optional(f, "period"),
          visitDate: isoDate(f, "visitDate"),
        },
        today,
      );
      return { notice: "Draft invoice created." };
    }
    case "quote": {
      const q = await createQuote(owner);
      return { to: `/quotes/${q.id}`, notice: "Quote started." };
    }
    case "consultation":
      await addConsultation(owner, consultationInput(f));
      return { notice: "Consultation added." };
    case "consultation-edit":
      await updateConsultation(str(f, "consultationId"), consultationInput(f), owner);
      return { notice: "Consultation saved." };
    case "consultation-remove":
      await deleteConsultation(str(f, "consultationId"), owner);
      return { notice: "Consultation removed." };
  }
  return null;
}
