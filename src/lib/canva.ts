import { env } from "cloudflare:workers";
import { canvaConnect, type CanvaConfig } from "@/adapters/canva-connect";
import type { Canva } from "@/app/canva";

const vars = env as unknown as Record<string, string | undefined>;

/**
 * This Worker's Canva app, or null until its client ID and secret are set (docs/canva.md).
 * Connecting needs only those two; making a Canva copy also needs the Brand template's ID.
 */
export function canvaConfig(): CanvaConfig | null {
  const clientId = vars["CANVA_CLIENT_ID"]?.trim();
  const clientSecret = vars["CANVA_CLIENT_SECRET"]?.trim();
  const brandTemplateId = vars["CANVA_BRAND_TEMPLATE_ID"]?.trim() || null;
  return clientId && clientSecret ? { clientId, clientSecret, brandTemplateId } : null;
}

/** This Worker's Canva, through the Connect API. */
export const canva = (config: CanvaConfig): Canva => canvaConnect(config);

/** How a Canva connect ended, as the callback reports it to Settings. */
export const CANVA_OUTCOMES = {
  connected: { notice: "Canva is connected." },
  not_set_up: { error: "Canva isn't set up on this site yet." },
  refused: { error: "Canva didn't connect. It may have been cancelled, or the Canva app's settings don't match. Check its redirect URL and scopes." },
  mismatch: { error: "That Canva sign-in didn't match. Try Connect Canva again." },
  failed: { error: "Canva didn't give the CRM its sign-in. Check the client ID and secret, then try again." },
} as const satisfies Record<string, { notice?: string; error?: string }>;
export type CanvaOutcome = keyof typeof CANVA_OUTCOMES;
