/**
 * The PDF port: prints a page of the CRM to a PDF, as Chrome's "Save as PDF" would, for any page
 * that is laid out for print (the Proposal pages; an Invoice's print page could use it too).
 * Cloudflare's Browser Run fills it (src/adapters/browser-run-pdf.ts); in development a stand-in
 * makes a one-page placeholder (src/adapters/stand-in-pdf.ts).
 */
export interface PdfMaker {
  /** Whether this is the stand-in, so a page can say its PDFs are placeholders. */
  readonly standIn: boolean;
  /**
   * The PDF of the page at `url`. `signIn` is the Florist's own sign-in cookie, so the browser
   * may open a page that is behind Cloudflare Access; it is used for this one page and kept nowhere.
   */
  pdf(url: string, signIn: readonly { name: string; value: string }[]): Promise<ArrayBuffer>;
}
