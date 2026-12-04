import { z } from "astro/zod";
import { makeCanvaCopy, makeProposalPdf, updateProposal } from "@/app";
import { proposalTotals, readDepositPercent, readPaletteColours, readPhotoIds, refuse, sectionPrice, STYLE_MAX_PHOTOS } from "@/core";
import { money, sectionPriceLabel } from "@/lib/format";
import { canva, canvaConfig } from "@/lib/canva";
import { files } from "@/lib/files";
import { pdfMaker } from "@/lib/pdf";
import { store } from "@/lib/store";
import { id, optional, optionalDate, richText, text } from "./fields";
import { readProposalForm } from "./proposal-form";
import { rawFormAction, readFields } from "./run";

const proposalFields = z.object({
  proposalId: id(),
  canvaUrl: text(),
  names: optional(),
  date: optionalDate(),
  venue: optional(),
  depositPercent: text(),
  palette: richText(),
  style: richText(),
  flowers: richText(),
  notes: richText(),
});

/** Saves the editor's fields. The business logic checks them and works out every figure. */
async function save(f: FormData) {
  const { proposalId, canvaUrl, depositPercent, ...fields } = readFields(proposalFields, f);
  if (canvaUrl && !/^https:\/\/([a-z0-9-]+\.)*canva\.com\//i.test(canvaUrl)) refuse("The design link should be a canva.com link.");
  const deposit = readDepositPercent(depositPercent);
  const paletteColours = readPaletteColours(f.getAll("palette_colour").map(String));
  const stylePhotos = readPhotoIds(f.getAll("style_photo").map(String), STYLE_MAX_PHOTOS, "The style");
  const flowerPhotos = readPhotoIds(f.getAll("flower_photo").map(String), null, "The flowers");
  const { sections, fees, postedAt } = readProposalForm(f);
  await updateProposal(store(), proposalId, { ...fields, canvaUrl: canvaUrl || null, depositPercent: deposit, paletteColours, stylePhotos, flowerPhotos, sections, fees });
  return { sections, fees, deposit, postedAt };
}

export const proposals = {
  /** Make the Canva copy: saves the editor first, then fills a new design from her Brand template and keeps its link. */
  makeCanvaCopy: rawFormAction(async (f) => {
    await save(f);
    const { proposalId } = readFields(z.object({ proposalId: id() }), f);
    const config = canvaConfig() ?? refuse("Canva isn't set up on this site yet.");
    const { leftOut } = await makeCanvaCopy(store(), canva(config), proposalId);
    const notice = leftOut.length
      ? `Canva copy made. Add these by hand, as the template has no room: ${leftOut.join(", ")}.`
      : "Canva copy made. Add the photos and swatches in Canva.";
    return { to: `/proposals/${proposalId}`, notice };
  }),

  /**
   * Make the PDF: saves the editor first, then has the headless browser print the Proposal pages,
   * with her sign-in so it can open them, and attaches the PDF to the Proposal.
   */
  makePdf: rawFormAction(async (f, context) => {
    await save(f);
    const { proposalId } = readFields(z.object({ proposalId: id() }), f);
    const url = new URL(`/proposals/${proposalId}/pages`, context.url).toString();
    // Cloudflare Access's sign-in cookie; there is none in development or staging's open mode.
    const access = context.cookies.get("CF_Authorization")?.value;
    await makeProposalPdf(store(), files(), pdfMaker(), proposalId, { url, signIn: access ? [{ name: "CF_Authorization", value: access }] : [] }, new Date().toISOString());
    return { to: `/proposals/${proposalId}`, notice: "PDF generated and attached to the proposal." };
  }),

  save: rawFormAction(async (f) => {
    await save(f);
    return { notice: "Proposal saved. The couple's value is its total." };
  }),

  /** Autosave: the editor posts the form as you type and shows the figures sent back, already worked out and formatted. */
  autosave: rawFormAction(async (f) => {
    const r = await save(f);
    const t = proposalTotals({ sections: r.sections, fees: r.fees, depositPercent: r.deposit });
    return {
      totals: { sections: money(t.sectionsPence), fees: money(t.feesPence), total: money(t.totalPence), deposit: money(t.depositPence) },
      depositLabel: `Deposit (${r.deposit}%)`,
      undecided: t.undecided.length ? `Not in the total until an option is chosen: ${t.undecided.join(", ")}.` : "",
      // Keyed by the posted section number, which is the editor's data-section.
      sectionPrices: Object.fromEntries(r.sections.map((s, k) => [r.postedAt[k], sectionPriceLabel(sectionPrice(s))])),
      saved: "All changes saved.",
    };
  }),
};
