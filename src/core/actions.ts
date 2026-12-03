import type { InvoiceKind, ReadyItem } from "./billing";
import type { IsoDate } from "./dates";
import { aKind, KINDS } from "./kinds";
import { isLost, type PipelineJob } from "./pipeline";
import { refuse } from "./refusal";

/** What the Florist can do to a Job or Contract from its page. The server refuses anything not offered here. */
export interface JobActions {
  /** The Stages it can move to, or null when it has no Pipeline or is Lost. */
  stages: readonly string[] | null;
  canMarkLost: boolean;
  canReopen: boolean;
  /** A Wedding takes one Proposal; everything else takes Quotes. */
  takesProposal: boolean;
  takesQuotes: boolean;
  /** Whether its price can be typed, or only comes from its accepted offer. */
  priceTyped: boolean;
  /** Whether its Details include the day: delivery, set-up and breakdown. */
  takesDay: boolean;
  takesConsultations: boolean;
  /** The kinds of Invoice it takes, in the order to offer them. */
  invoiceKinds: readonly InvoiceKind[];
}

export function jobActions(job: PipelineJob): JobActions {
  const rules = KINDS[job.type];
  const pipeline = rules.pipeline;
  const lost = isLost(job);
  return {
    stages: pipeline && !lost ? pipeline : null,
    canMarkLost: !!pipeline && !lost && job.stage !== pipeline.at(-1),
    canReopen: lost,
    takesProposal: rules.offer === "proposal",
    takesQuotes: rules.offer === "quote",
    priceTyped: rules.priceTyped,
    takesDay: rules.takesDay,
    takesConsultations: rules.takesConsultations,
    invoiceKinds: rules.invoiceKinds,
  };
}

/** Refuses a Proposal for work that doesn't take one. */
export function checkTakesProposal(job: PipelineJob): void {
  if (!jobActions(job).takesProposal) refuse(`${aKind(job.type)} is priced with a quote, not a proposal.`);
}

/** Refuses a typed price for work whose price only comes from its accepted Proposal or Quote. */
export function checkPriceTyped(job: PipelineJob): void {
  if (!jobActions(job).priceTyped) {
    refuse(`${aKind(job.type)}'s value comes from its accepted ${KINDS[job.type].offer}.`);
  }
}

/** Refuses attaching a Job to a Contract unless it is an Event or One-off order for the same Client. */
export function checkContractJob(job: { type: PipelineJob["type"]; clientId: string }, contract: { clientId: string }): void {
  if (job.type === "wedding" || job.type === "contract") refuse("Only an event or a one-off order can be part of a contract.");
  if (job.clientId !== contract.clientId) refuse("That contract is for another client.");
}

/** Refuses a Quote for work that doesn't take one. */
export function checkTakesQuote(job: PipelineJob): void {
  if (!jobActions(job).takesQuotes) refuse(`${aKind(job.type)} is priced with its proposal, not a quote.`);
}

/**
 * Refuses a new Invoice a Job or Contract doesn't take: the wrong kind, nothing to pay, or
 * Contract Visits that `readyToInvoice` no longer offers, for example after a second click.
 */
export function checkNewInvoice(
  job: PipelineJob,
  invoice: { kind: InvoiceKind; amountPence: number; period?: string | null | undefined; visitDate?: IsoDate | null | undefined },
  ready: readonly ReadyItem[],
): void {
  if (!jobActions(job).invoiceKinds.includes(invoice.kind)) refuse(`${aKind(job.type)} doesn't take that kind of invoice.`);
  if (!(invoice.amountPence > 0)) refuse("The amount must be more than zero.");
  if (invoice.period && !ready.some((r) => r.kind === "monthly" && r.period === invoice.period)) refuse("Those visits are already invoiced.");
  if (invoice.visitDate && !ready.some((r) => r.kind === "visit" && r.visitDate === invoice.visitDate)) refuse("That visit is already invoiced.");
}
