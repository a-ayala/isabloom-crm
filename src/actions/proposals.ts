import { z } from "astro/zod";
import { markProposalSent, updateProposal } from "@/app";
import { proposalTotals, readDepositPercent, refuse, sectionPrice } from "@/core";
import { money, sectionPriceLabel, today } from "@/lib/format";
import { store } from "@/lib/store";
import { id, optional, optionalDate, text } from "./fields";
import { readProposalForm } from "./proposal-form";
import { formAction, rawFormAction, readFields } from "./run";

const proposalFields = z.object({
  proposalId: id(),
  canvaUrl: text(),
  names: optional(),
  date: optionalDate(),
  venue: optional(),
  depositPercent: text(),
});

/** Saves the editor's fields. The business logic checks them and works out every figure. */
async function save(f: FormData) {
  const { proposalId, canvaUrl, depositPercent, ...fields } = readFields(proposalFields, f);
  if (canvaUrl && !/^https:\/\/([a-z0-9-]+\.)*canva\.com\//i.test(canvaUrl)) refuse("The design link should be a canva.com link.");
  const deposit = readDepositPercent(depositPercent);
  const { sections, fees, postedAt } = readProposalForm(f);
  await updateProposal(store(), proposalId, { ...fields, canvaUrl: canvaUrl || null, depositPercent: deposit, sections, fees });
  return { sections, fees, deposit, postedAt };
}

export const proposals = {
  /** Notes the day it went to the couple, and asks whether to move the wedding to Proposal. */
  markSent: formAction(z.object({ proposalId: id() }), async ({ proposalId }) => {
    const { weddingId, prompt } = await markProposalSent(store(), proposalId, today());
    return { to: `/weddings/${weddingId}${prompt ? `?prompt=${prompt.to}&after=${prompt.after}` : ""}`, notice: "Proposal marked as sent." };
  }),

  save: rawFormAction(async (f) => {
    await save(f);
    return { notice: "Proposal saved. The wedding's value is its total." };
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
