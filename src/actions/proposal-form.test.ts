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
      s0_o0_price: "150", s0_o0_desc: "",
      s0_o1_price: "£200", s0_o1_desc: "Extra large, trailing",
      s0_o2_price: "", s0_o2_desc: "",
      s1_title: "", s1_desc: "", s1_o0_price: "", s1_o0_desc: "",
      s2_title: "Old idea", s2_desc: "x", s2_remove: "1",
      f0_label: "Travel", f0_price: "45", f1_label: "", f1_price: "",
    });
    expect(readProposalForm(f)).toEqual({
      sections: [{
        title: "Bridal bouquet", description: "Loose", chosen: 1,
        options: [
          { description: "", pricePence: 15000 },
          { description: "Extra large, trailing", pricePence: 20000 },
        ],
      }],
      fees: [{ label: "Travel", pricePence: 4500 }],
      postedAt: [0],
    });
  });

  it("keeps the Part a section sits under on the pages, and leaves it off when blank", () => {
    const f = form({
      s0_title: "Ceremony table", s0_desc: "Long and low", s0_part: " The Ceremony ",
      s1_title: "Arch", s1_desc: "Meadow", s1_part: "",
    });
    expect(readProposalForm(f).sections).toEqual([
      { title: "Ceremony table", description: "Long and low", options: [], chosen: null, part: "The Ceremony" },
      { title: "Arch", description: "Meadow", options: [], chosen: null },
    ]);
  });

  it("keeps a section's photos in order, up to four", () => {
    const f = new FormData();
    f.set("s0_title", "Buttonholes");
    f.set("s0_desc", "");
    for (const id of ["p2", "p1"]) f.append("s0_photo", id);
    expect(readProposalForm(f).sections[0]).toMatchObject({ photos: ["p2", "p1"] });
    for (const id of ["p3", "p4", "p5"]) f.append("s0_photo", id);
    expect(() => readProposalForm(f)).toThrow("Buttonholes can have up to 4 photos.");
  });

  it("reads an option priced per unit as its quantity and the price each", () => {
    const f = form({ s0_title: "Buttonholes", s0_desc: "", s0_o0_price: "9", s0_o0_desc: "", s0_o0_per: "unit", s0_o0_qty: "10" });
    expect(readProposalForm(f).sections[0]!.options).toEqual([{ description: "", pricePence: 900, quantity: 10 }]);
    const missing = form({ s0_title: "Buttonholes", s0_desc: "", s0_o0_price: "9", s0_o0_desc: "", s0_o0_per: "unit", s0_o0_qty: "" });
    expect(() => readProposalForm(missing)).toThrow("Give Buttonholes a quantity, such as 10.");
  });

  it("says which posted section each saved one came from, so the page can show its price in the right place", () => {
    const f = form({
      s0_title: "Old idea", s0_desc: "x", s0_remove: "1",
      s1_title: "", s1_desc: "",
      s2_title: "Arch", s2_desc: "", s2_o0_price: "0.00", s2_o0_desc: "",
    });
    const r = readProposalForm(f);
    expect(r.postedAt).toEqual([2]);
    expect(r.sections[0]!.options[0]!.pricePence).toBe(0);
  });

  it("keeps an option that is only a price", () => {
    const r = readProposalForm(form({ s0_title: "Arch", s0_desc: "", s0_o0_price: "600", s0_o0_desc: "" }));
    expect(r.sections[0]!.options).toEqual([{ description: "", pricePence: 60000 }]);
  });

  it("asks for a price on an option that is only described", () => {
    expect(() => readProposalForm(form({ s0_title: "Arch", s0_desc: "", s0_o0_price: "", s0_o0_desc: "Full arch" }))).toThrow('Give "Full arch" in Arch a price.');
  });
});
