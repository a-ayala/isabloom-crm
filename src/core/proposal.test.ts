import { describe, expect, it } from "vitest";
import { optionPrice, proposalTotals, readDepositPercent, readPaletteColours, readQuantity, coupleValue, readCanvaLink, readMadeIn, PALETTE_MAX_COLOURS, type ProposalSection } from "./index";

const bouquet: ProposalSection = {
  title: "Bridal bouquet",
  description: "Loose garden style",
  options: [
    { description: "Roses and sweet peas", pricePence: 15000 },
    { description: "With trailing foliage", pricePence: 20000 },
  ],
  chosen: null,
};
const palette: ProposalSection = { title: "Palette", description: "Peach and cream", options: [], chosen: null };
const arch: ProposalSection = { title: "Ceremony arch", description: "", options: [{ description: "", pricePence: 60000 }], chosen: null };
const fees = [
  { label: "Travel", pricePence: 4500 },
  { label: "Set-up and breakdown", pricePence: 12000 },
];

describe("proposal totals", () => {
  it("adds single-option sections and fees, and suggests a 10% deposit", () => {
    expect(proposalTotals({ sections: [palette, arch], fees, depositPercent: 10 })).toEqual({
      sectionsPence: 60000,
      feesPence: 16500,
      totalPence: 76500,
      depositPence: 7650,
      undecided: [],
    });
  });

  it("leaves a section with several options out of the total until one is chosen", () => {
    expect(proposalTotals({ sections: [bouquet, arch], fees: [], depositPercent: 10 }).undecided).toEqual(["Bridal bouquet"]);
    expect(proposalTotals({ sections: [{ ...bouquet, chosen: 1 }, arch], fees: [], depositPercent: 25 })).toMatchObject({
      totalPence: 80000,
      depositPence: 20000,
      undecided: [],
    });
  });

  it("is the couple's value as it stands, leaving undecided sections out, and none before a proposal", () => {
    expect(coupleValue({ sections: [bouquet, arch], fees: [], depositPercent: 10 })).toBe(60000);
    expect(coupleValue({ sections: [{ ...bouquet, chosen: 0 }], fees, depositPercent: 10 })).toBe(31500);
    expect(coupleValue(null)).toBeNull();
  });

  it("refuses a deposit outside 0 to 100%", () => {
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: 120 })).toThrow(/between/);
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: Number.NaN })).toThrow(/between/);
  });

  it("reads the deposit percentage the Florist typed, 10% when left blank", () => {
    expect(readDepositPercent("25")).toBe(25);
    expect(readDepositPercent("")).toBe(10);
    expect(() => readDepositPercent("12.5")).toThrow("The deposit should be a whole percentage from 0 to 100.");
    expect(() => readDepositPercent("abc")).toThrow("The deposit should be a whole percentage from 0 to 100.");
    expect(() => readDepositPercent("101")).toThrow("The deposit should be a whole percentage from 0 to 100.");
  });
});

describe("the colour palette", () => {
  it("keeps the colours picked, in order, in one spelling, once each", () => {
    expect(readPaletteColours(["#F4C9A8", "#efe6d2", "#f4c9a8", "#9AA58E"])).toEqual(["#f4c9a8", "#efe6d2", "#9aa58e"]);
  });

  it("is empty until a colour is picked", () => {
    expect(readPaletteColours([])).toEqual([]);
  });

  it("refuses something that isn't a colour", () => {
    expect(() => readPaletteColours(["peach"])).toThrow("Pick each palette colour from the colour picker.");
  });

  it("holds at most a handful of colours", () => {
    const many = Array.from({ length: PALETTE_MAX_COLOURS + 1 }, (_, i) => `#0000${String(i).padStart(2, "0")}`);
    expect(() => readPaletteColours(many)).toThrow(`A palette holds up to ${PALETTE_MAX_COLOURS} colours.`);
  });
});

describe("an option's price", () => {
  it("is one price for the option, or a quantity at a price each", () => {
    expect(optionPrice({ description: "Arch", pricePence: 60000 })).toBe(60000);
    expect(optionPrice({ description: "Buttonholes", pricePence: 900, quantity: 10 })).toBe(9000);
  });

  it("counts a per-unit option's whole price toward the total", () => {
    const buttonholes: ProposalSection = { title: "Buttonholes", description: "", options: [{ description: "", pricePence: 900, quantity: 10 }], chosen: null };
    expect(proposalTotals({ sections: [buttonholes], fees: [], depositPercent: 10 }).totalPence).toBe(9000);
  });

  it("reads a quantity as a whole number from 1", () => {
    expect(readQuantity("10", "Buttonholes")).toBe(10);
    expect(() => readQuantity("", "Buttonholes")).toThrow("Give Buttonholes a quantity, such as 10.");
    expect(() => readQuantity("2.5", "Buttonholes")).toThrow("Give Buttonholes a quantity, such as 10.");
    expect(() => readQuantity("0", "Buttonholes")).toThrow("Give Buttonholes a quantity, such as 10.");
  });
});

describe("a proposal made in Canva", () => {
  const sections: ProposalSection[] = [{ title: "Bouquet", description: "", options: [{ description: "", pricePence: 20000 }], chosen: null }];

  it("is worth the price she typed, not its sections, and nothing until she types one", () => {
    expect(coupleValue({ sections, fees: [], depositPercent: 10, madeIn: "canva", canvaPricePence: 185000 })).toBe(185000);
    expect(coupleValue({ sections, fees: [], depositPercent: 10, madeIn: "canva", canvaPricePence: null })).toBeNull();
    expect(coupleValue({ sections, fees: [], depositPercent: 10, madeIn: "editor", canvaPricePence: 185000 })).toBe(20000);
  });

  it("keeps a canva.com link, or none", () => {
    expect(readCanvaLink(" https://www.canva.com/design/DAG1/edit ")).toBe("https://www.canva.com/design/DAG1/edit");
    expect(readCanvaLink("")).toBeNull();
    expect(() => readCanvaLink("https://example.com/x")).toThrow("canva.com link");
    expect([readMadeIn("canva"), readMadeIn("editor"), readMadeIn("")]).toEqual(["canva", "editor", "editor"]);
  });
});
