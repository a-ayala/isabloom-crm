import { describe, expect, it } from "vitest";
import { proposalTotals, readDepositPercent, weddingValue, type ProposalSection } from "./index";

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

  it("is the wedding's value as it stands, leaving undecided sections out, and none before a proposal", () => {
    expect(weddingValue({ sections: [bouquet, arch], fees: [], depositPercent: 10 })).toBe(60000);
    expect(weddingValue({ sections: [{ ...bouquet, chosen: 0 }], fees, depositPercent: 10 })).toBe(31500);
    expect(weddingValue(null)).toBeNull();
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
