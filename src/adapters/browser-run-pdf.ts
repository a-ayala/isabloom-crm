import type { PdfMaker } from "@/app/pdf";

/**
 * PDFs from Cloudflare's headless Chrome (Browser Run, the BROWSER binding), through its pdf quick
 * action. The page sets its own paper size with CSS @page, and its backgrounds and colours print.
 */
export function browserRunPdf(browser: BrowserRun): PdfMaker {
  return {
    standIn: false,
    async pdf(url, signIn) {
      const response = await browser.quickAction("pdf", {
        url,
        cookies: signIn.map((c) => ({ name: c.name, value: c.value, url, secure: true, httpOnly: true })),
        // Wait for the photos and fonts as well as the page.
        gotoOptions: { waitUntil: "networkidle0", timeout: 45_000 },
        emulateMediaType: "print",
        pdfOptions: { printBackground: true, preferCSSPageSize: true, timeout: 45_000 },
      });
      if (!response.ok) throw new Error(`Browser Run answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
      return response.arrayBuffer();
    },
  };
}
