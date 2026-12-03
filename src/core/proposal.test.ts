import { describe, expect, it } from "vitest";
import { proposalStatusChange, proposalTotals, readDepositPercent, readSections, valueOnSave, type ProposalSection } from "./index";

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

  it("sets a job value from the total so far when accepted, leaving undecided sections out", () => {
    expect(valueOnSave("sent", "accepted", "wedding", { sections: [bouquet, arch], fees: [], depositPercent: 10 })).toBe(60000);
    expect(valueOnSave("draft", "accepted", "event", { sections: [{ ...bouquet, chosen: 0 }], fees, depositPercent: 10 })).toBe(31500);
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

describe("job value on saving a proposal", () => {
  const p = { sections: [arch], fees: [], depositPercent: 10 };

  it("sets the value only on the save that accepts it, so a later edit or a value typed by hand is kept", () => {
    expect(valueOnSave("accepted", "accepted", "wedding", p)).toBeNull();
    expect(valueOnSave("sent", "sent", "wedding", p)).toBeNull();
  });

  it("leaves a contract's price on its schedule, and skips a total of nothing", () => {
    expect(valueOnSave("sent", "accepted", "contract", p)).toBeNull();
    expect(valueOnSave("sent", "accepted", "wedding", { sections: [palette], fees: [], depositPercent: 10 })).toBeNull();
  });
});

describe("proposal status", () => {
  it("dates the proposal as sent when it first reaches the client, even if it goes straight to accepted", () => {
    expect(proposalStatusChange({ status: "draft", sentOn: null }, "sent", "2026-12-02")).toEqual({ status: "sent", sentOn: "2026-12-02", accepted: false });
    expect(proposalStatusChange({ status: "draft", sentOn: null }, "accepted", "2026-12-02")).toEqual({ status: "accepted", sentOn: "2026-12-02", accepted: true });
    expect(proposalStatusChange({ status: "generated", sentOn: null }, "declined", "2026-12-02")).toEqual({ status: "declined", sentOn: "2026-12-02", accepted: false });
  });

  it("keeps the first sent date, and sets none while it is still being drafted", () => {
    expect(proposalStatusChange({ status: "sent", sentOn: "2026-11-20" }, "accepted", "2026-12-02")).toEqual({ status: "accepted", sentOn: "2026-11-20", accepted: true });
    expect(proposalStatusChange({ status: "draft", sentOn: null }, "generated", "2026-12-02")).toEqual({ status: "generated", sentOn: null, accepted: false });
  });

  it("says a save accepts it only on the change to accepted, not on every later save", () => {
    expect(proposalStatusChange({ status: "accepted", sentOn: "2026-11-20" }, "accepted", "2026-12-02").accepted).toBe(false);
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
