import { cleanRichText } from "@/lib/rich-text";
import { readPhotoIds, readQuantity, refuse, SECTION_MAX_PHOTOS, type ProposalFee, type ProposalOption, type ProposalSection } from "@/core";
import { posted as str } from "./fields";

const money = (raw: string): number | null => {
  const v = raw.replace(/[£,\s]/g, "");
  if (!v) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(v)) refuse(`"${raw}" isn't an amount in pounds.`);
  return Math.round(Number(v) * 100);
};

/**
 * Read the Proposal editor's numbered fields: s0_title, s0_desc, s0_o0_price, s0_o0_desc,
 * s0_o0_per ("unit" for a quantity at a price each) and s0_o0_qty, s0_chosen, s0_part, s0_photo (repeated, in order), s0_remove, and f0_label, f0_price for fees. Blank rows are dropped.
 * `postedAt` gives the posted number (the `s0` in s0_title) of each section kept.
 */
export function readProposalForm(f: FormData): { sections: ProposalSection[]; fees: ProposalFee[]; postedAt: number[] } {
  const sections: ProposalSection[] = [];
  const postedAt: number[] = [];
  for (let i = 0; f.has(`s${i}_title`); i++) {
    if (str(f, `s${i}_remove`)) continue;
    const title = str(f, `s${i}_title`);
    const options: ProposalOption[] = [];
    let chosen: number | null = null;
    const chosenField = str(f, `s${i}_chosen`);
    for (let j = 0; f.has(`s${i}_o${j}_price`); j++) {
      const description = str(f, `s${i}_o${j}_desc`);
      const price = money(str(f, `s${i}_o${j}_price`));
      if (!description && price == null) continue;
      if (!title) refuse("Give every section with options a title.");
      if (price == null) refuse(`Give "${description}" in ${title} a price.`);
      if (chosenField === String(j)) chosen = options.length;
      const perUnit = str(f, `s${i}_o${j}_per`) === "unit";
      const quantity = perUnit ? readQuantity(str(f, `s${i}_o${j}_qty`), description ? `"${description}" in ${title}` : title) : null;
      options.push({ description, pricePence: price, ...(quantity ? { quantity } : {}) });
    }
    const description = cleanRichText(str(f, `s${i}_desc`)) ?? "";
    if (!title && !description && !f.getAll(`s${i}_photo`).length) continue;
    const part = str(f, `s${i}_part`);
    const photos = readPhotoIds(f.getAll(`s${i}_photo`).map(String), SECTION_MAX_PHOTOS, title || "A section");
    sections.push({
      title: title || "Untitled section",
      description,
      options,
      chosen: options.length > 1 ? chosen : null,
      ...(part ? { part } : {}),
      ...(photos.length ? { photos } : {}),
    });
    postedAt.push(i);
  }
  const fees: ProposalFee[] = [];
  for (let i = 0; f.has(`f${i}_label`); i++) {
    const label = str(f, `f${i}_label`);
    const price = money(str(f, `f${i}_price`));
    if (!label && price == null) continue;
    fees.push({ label: label || "Fee", pricePence: price ?? 0 });
  }
  return { sections, fees, postedAt };
}
