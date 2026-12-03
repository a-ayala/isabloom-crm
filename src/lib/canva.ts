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
