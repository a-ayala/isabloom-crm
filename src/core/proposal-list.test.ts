import { describe, expect, it } from "vitest";
import { proposalList, type ProposalSection } from "./index";

const blank = { names: null, date: null, venue: null, madeIn: "editor" as const, canvaUrl: null, canvaPricePence: null, sections: [] as ProposalSection[], fees: [], depositPercent: 10, pdfMadeAt: null };
const couples = [
  { id: "a", names: "Ada & Ben", date: "2027-06-01", venue: "Barn", folder: "booked" as const },
  { id: "b", names: "Cara & Dan", date: "2026-05-01", venue: null, folder: "done" as const },
  { id: "c", names: "Eve & Finn", date: null, venue: null, folder: "prospect" as const },
];
const proposals = [
  { ...blank, id: "pa", coupleId: "a", sections: [{ title: "Arch", description: "", options: [{ description: "", pricePence: 100000 }, { description: "", pricePence: 80000 }], chosen: null }], pdfMadeAt: "2026-12-01T10:00:00Z" },
  { ...blank, id: "pb", coupleId: "b", madeIn: "canva" as const, canvaUrl: "https://www.canva.com/d/1", canvaPricePence: 250000, pdfMadeAt: "2026-01-01T10:00:00Z" },
  { ...blank, id: "pc", coupleId: "c", names: "Eve & Finn Moss" },
];

describe("the proposals list", () => {
  it("lists upcoming weddings soonest first, with undated ones last", () => {
    expect(proposalList(proposals, couples, "upcoming", "2026-12-04").map((r) => r.id)).toEqual(["pa", "pc"]);
  });

  it("lists past weddings apart, and every one together", () => {
    expect(proposalList(proposals, couples, "past", "2026-12-04").map((r) => r.id)).toEqual(["pb"]);
    expect(proposalList(proposals, couples, "all", "2026-12-04").map((r) => r.id)).toEqual(["pa", "pc", "pb"]);
  });

  it("gives each its value, open choices and PDF, and a Canva one its price and link alone", () => {
    const [a, c, b] = proposalList(proposals, couples, "all", "2026-12-04");
    expect([a!.names, a!.valuePence, a!.undecided, a!.pdfMadeAt, a!.venue]).toEqual(["Ada & Ben", 0, ["Arch"], "2026-12-01T10:00:00Z", "Barn"]);
    expect([b!.madeIn, b!.valuePence, b!.pdfMadeAt, b!.canvaUrl]).toEqual(["canva", 250000, null, "https://www.canva.com/d/1"]);
    expect(c!.names).toBe("Eve & Finn Moss");
  });
});
