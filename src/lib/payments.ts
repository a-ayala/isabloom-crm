import { standInStripe } from "@/adapters/stand-in-stripe";
import type { Payments } from "@/app";

/** This Worker's payments: the stand-in for Stripe until the real adapter is written (ADR 0007). */
export const payments = (): Payments => standInStripe();
