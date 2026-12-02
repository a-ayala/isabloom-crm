import type { ProposalFee, ProposalOption, ProposalSection } from "@/core";
import { str } from "./forms";

const money = (raw: string): number | null => {
  const v = raw.replace(/[£,\s]/g, "");
  if (!v) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(v)) throw new Error(`"${raw}" isn't an amount in pounds.`);
  return Math.round(Number(v) * 100);
};

/**
 * Read the Proposal editor's numbered fields: s0_title, s0_desc, s0_o0_label, s0_o0_desc,
 * s0_o0_price, s0_chosen, s0_remove, and f0_label, f0_price for fees. Blank rows are dropped.
 */
export function readProposalForm(f: FormData): { sections: ProposalSection[]; fees: ProposalFee[] } {
  const sections: ProposalSection[] = [];
  for (let i = 0; f.has(`s${i}_title`); i++) {
    if (str(f, `s${i}_remove`)) continue;
    const title = str(f, `s${i}_title`);
    const options: ProposalOption[] = [];
    let chosen: number | null = null;
    const chosenField = str(f, `s${i}_chosen`);
    for (let j = 0; f.has(`s${i}_o${j}_label`); j++) {
      const label = str(f, `s${i}_o${j}_label`);
      const price = money(str(f, `s${i}_o${j}_price`));
      if (!label && price == null) continue;
      if (!title) throw new Error("Give every section with options a title.");
      if (price == null) throw new Error(`Give "${label}" in ${title} a price.`);
      if (chosenField === String(j)) chosen = options.length;
      options.push({ label: label || "Option", description: str(f, `s${i}_o${j}_desc`), pricePence: price });
    }
    const description = str(f, `s${i}_desc`);
    if (!title && !description) continue;
    sections.push({ title: title || "Untitled section", description, options, chosen: options.length > 1 ? chosen : null });
  }
  const fees: ProposalFee[] = [];
  for (let i = 0; f.has(`f${i}_label`); i++) {
    const label = str(f, `f${i}_label`);
    const price = money(str(f, `f${i}_price`));
    if (!label && price == null) continue;
    fees.push({ label: label || "Fee", pricePence: price ?? 0 });
  }
  return { sections, fees };
}
