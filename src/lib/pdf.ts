import { env } from "cloudflare:workers";
import { browserRunPdf } from "@/adapters/browser-run-pdf";
import { standInPdf } from "@/adapters/stand-in-pdf";
import type { PdfMaker } from "@/app/pdf";

/**
 * This Worker's PDF maker: Browser Run on staging and live, the stand-in in local development
 * and the end-to-end tests, where there is no headless Chrome.
 */
export const pdfMaker = (): PdfMaker => (import.meta.env.DEV ? standInPdf() : browserRunPdf(env.BROWSER));
