/**
 * The payments port: what the use cases need from Stripe, and nothing more (ADR 0007).
 * Until the real Stripe adapter is written, a stand-in fills it (src/adapters/stand-in-stripe.ts):
 * it answers like Stripe would, and the Florist simulates the payment herself.
 */
export interface Payments {
  /** Whether this is the stand-in, so the pages can offer "Simulate payment". */
  readonly standIn: boolean;
  /** Create and send an Invoice to the couple. Returns Stripe's id for it, and its page if there is one. */
  send(invoice: PaymentRequest): Promise<{ stripeInvoiceId: string; stripeUrl: string | null }>;
}

export interface PaymentRequest {
  number: string;
  description: string;
  amountPence: number;
  dueOn: string | null;
  // Who the bill is to: the payer if there is one, otherwise the couple.
  billTo: { name: string; email: string | null };
}
