import { describe, expect, it } from "vitest";
import { acceptedValue, proposalTotals, readSections, type ProposalSection } from "./index";

const bouquet: ProposalSection = {
  title: "Bridal bouquet",
  description: "Loose garden style",
  options: [
    { label: "Large", description: "Roses and sweet peas", pricePence: 15000 },
    { label: "Extra large", description: "With trailing foliage", pricePence: 20000 },
  ],
  chosen: null,
};
const palette: ProposalSection = { title: "Palette", description: "Peach and cream", options: [], chosen: null };
const arch: ProposalSection = { title: "Ceremony arch", description: "", options: [{ label: "Arch", description: "", pricePence: 60000 }], chosen: null };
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

  it("won't set a job value from a proposal with an undecided section", () => {
    expect(() => acceptedValue({ sections: [bouquet], fees: [], depositPercent: 10 })).toThrow(/Bridal bouquet/);
    expect(acceptedValue({ sections: [{ ...bouquet, chosen: 0 }], fees, depositPercent: 10 })).toBe(31500);
  });

  it("refuses a deposit outside 0 to 100%", () => {
    expect(() => proposalTotals({ sections: [], fees: [], depositPercent: 120 })).toThrow(/between/);
  });
});

describe("stored sections", () => {
  it("reads the first version's fixed text sections as descriptive sections", () => {
    expect(readSections({ palette: "Peach", ceremony: "", notes: "Deposit on booking" })).toEqual([
      { title: "Colour palette and style", description: "Peach", options: [], chosen: null },
      { title: "Notes and terms", description: "Deposit on booking", options: [], chosen: null },
    ]);
    expect(readSections([arch])).toEqual([arch]);
  });
});
