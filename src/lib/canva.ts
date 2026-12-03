import { env } from "cloudflare:workers";
import { canvaConnect, type CanvaConfig } from "@/adapters/canva-connect";
import type { Canva } from "@/app/canva";

const vars = env as unknown as Record<string, string | undefined>;

/** This Worker's Canva app, or null until its secrets are set (docs/canva.md). */
export function canvaConfig(): CanvaConfig | null {
  const clientId = vars["CANVA_CLIENT_ID"];
  const clientSecret = vars["CANVA_CLIENT_SECRET"];
  const brandTemplateId = vars["CANVA_BRAND_TEMPLATE_ID"];
  return clientId && clientSecret && brandTemplateId ? { clientId, clientSecret, brandTemplateId } : null;
}

/** This Worker's Canva, through the Connect API. */
export const canva = (config: CanvaConfig): Canva => canvaConnect(config);
