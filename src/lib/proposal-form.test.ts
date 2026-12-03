import { describe, expect, it } from "vitest";
import { readProposalForm } from "./proposal-form";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("proposal editor form", () => {
  it("reads sections with options, the chosen option, and fees, dropping blank rows", () => {
    const f = form({
      s0_title: "Bridal bouquet", s0_desc: "Loose", s0_chosen: "1",
      s0_o0_label: "Large", s0_o0_desc: "", s0_o0_price: "150",
      s0_o1_label: "Extra large", s0_o1_desc: "Trailing", s0_o1_price: "£200",
      s0_o2_label: "", s0_o2_desc: "", s0_o2_price: "",
      s1_title: "", s1_desc: "", s1_o0_label: "", s1_o0_desc: "", s1_o0_price: "",
      s2_title: "Old idea", s2_desc: "x", s2_remove: "1",
      f0_label: "Travel", f0_price: "45", f1_label: "", f1_price: "",
    });
    expect(readProposalForm(f)).toEqual({
      sections: [{
        title: "Bridal bouquet", description: "Loose", chosen: 1,
        options: [
          { label: "Large", description: "", pricePence: 15000 },
          { label: "Extra large", description: "Trailing", pricePence: 20000 },
        ],
      }],
      fees: [{ label: "Travel", pricePence: 4500 }],
      postedAt: [0],
    });
  });

  it("says which posted section each saved one came from, so the page can show its price in the right place", () => {
    const f = form({
      s0_title: "Old idea", s0_desc: "x", s0_remove: "1",
      s1_title: "", s1_desc: "",
      s2_title: "Arch", s2_desc: "", s2_o0_label: "Arch", s2_o0_price: "0.00",
    });
    const r = readProposalForm(f);
    expect(r.postedAt).toEqual([2]);
    expect(r.sections[0]!.options[0]!.pricePence).toBe(0);
  });

  it("asks for a price on every option", () => {
    expect(() => readProposalForm(form({ s0_title: "Arch", s0_desc: "", s0_o0_label: "Arch", s0_o0_price: "" }))).toThrow(/price/);
  });
});
