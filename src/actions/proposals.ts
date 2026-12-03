import { z } from "astro/zod";
import { updateProposal } from "@/app";
import { PROPOSAL_STATUSES, proposalTotals, readDepositPercent, refuse, sectionPrice } from "@/core";
import { money, sectionPriceLabel, today } from "@/lib/format";
import { store } from "@/lib/store";
import { choice, id, optional, optionalDate, text } from "./fields";
import { readProposalForm } from "./proposal-form";
import { rawFormAction, readFields } from "./run";

const proposalFields = z.object({
  proposalId: id(),
  status: choice(PROPOSAL_STATUSES, { fallback: "draft" }),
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
  const saved = await updateProposal(store(), proposalId, { ...fields, canvaUrl: canvaUrl || null, depositPercent: deposit, sections, fees }, today());
  return { accepted: saved.accepted, valueSet: saved.valuePence != null, sections, fees, deposit, postedAt };
}

export const proposals = {
  save: rawFormAction(async (f) => {
    const r = await save(f);
    return { notice: r.valueSet ? "Proposal accepted. The job's value is now its total." : r.accepted ? "Proposal accepted." : "Proposal saved." };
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
      saved: r.valueSet ? "Saved. Accepted: the job's value is now this total." : r.accepted ? "Saved. Accepted." : "All changes saved.",
    };
  }),
};
