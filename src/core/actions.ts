import { invoiceKindsFor, type InvoiceKind, type ReadyItem } from "./billing";
import type { IsoDate } from "./dates";
import { aJob, isLost, pipelineFor, type PipelineJob } from "./pipeline";
import { refuse } from "./refusal";

/** What the Florist can do to a Job from its page. The server refuses anything not offered here. */
export interface JobActions {
  /** The Stages the Job can move to, or null when it has no Pipeline or is Lost. */
  stages: readonly string[] | null;
  canMarkLost: boolean;
  canReopen: boolean;
  takesProposal: boolean;
  takesDayPlan: boolean;
  takesConsultations: boolean;
  /** The kinds of Invoice it takes, in the order to offer them. */
  invoiceKinds: readonly InvoiceKind[];
}

export function jobActions(job: PipelineJob): JobActions {
  const pipeline = pipelineFor(job.type);
  const lost = isLost(job);
  return {
    stages: pipeline && !lost ? pipeline : null,
    canMarkLost: !!pipeline && !lost && job.stage !== pipeline.at(-1),
    canReopen: lost,
    takesProposal: job.type !== "order",
    takesDayPlan: job.type === "wedding" || job.type === "event",
    takesConsultations: !!pipeline,
    invoiceKinds: invoiceKindsFor(job.type),
  };
}

/** Refuses a Proposal for a Job that doesn't take one. */
export function checkTakesProposal(job: PipelineJob): void {
  if (!jobActions(job).takesProposal) refuse(`${aJob(job.type)} doesn't take a proposal.`);
}

/**
 * Refuses a new Invoice a Job doesn't take: the wrong kind, nothing to pay, or Contract Visits
 * that `readyToInvoice` no longer offers, for example after a second click on Create draft.
 */
export function checkNewInvoice(
  job: PipelineJob,
  invoice: { kind: InvoiceKind; amountPence: number; period?: string | null | undefined; visitDate?: IsoDate | null | undefined },
  ready: readonly ReadyItem[],
): void {
  if (!jobActions(job).invoiceKinds.includes(invoice.kind)) refuse(`${aJob(job.type)} doesn't take that kind of invoice.`);
  if (!(invoice.amountPence > 0)) refuse("The amount must be more than zero.");
  if (invoice.period && !ready.some((r) => r.kind === "monthly" && r.period === invoice.period)) refuse("Those visits are already invoiced.");
  if (invoice.visitDate && !ready.some((r) => r.kind === "visit" && r.visitDate === invoice.visitDate)) refuse("That visit is already invoiced.");
}
