import type { Payments } from "@/app/payments";

/**
 * A stand-in for Stripe behind the payments port. Sending an Invoice "creates" it with a made-up
 * Stripe id and no page; the Florist then simulates the payment, which takes the same path a
 * Stripe webhook will. Swapping in real Stripe means writing an adapter with the same shape.
 */
export const standInStripe = (): Payments => ({
  standIn: true,
  async send(invoice) {
    return { stripeInvoiceId: `in_standin_${invoice.number.replace(/\W/g, "").toLowerCase()}`, stripeUrl: null };
  },
});
