import { describe, expect, it } from "vitest";
import { checkArchive, withoutArchived } from "./index";

describe("archiving", () => {
  it("refuses a couple with an invoice still outstanding", () => {
    expect(() => checkArchive([{ status: "paid" }, { status: "draft" }])).toThrow(
      "Settle this couple's invoices before archiving: void any drafts, and mark sent ones paid or void.",
    );
    expect(() => checkArchive([{ status: "sent" }])).toThrow("Settle this couple's invoices before archiving");
  });

  it("allows one whose invoices are all paid or void", () => {
    expect(() => checkArchive([])).not.toThrow();
    expect(() => checkArchive([{ status: "void" }, { status: "paid" }])).not.toThrow();
  });
});

describe("the book without archived couples", () => {
  const book = {
    couples: [
      { id: "ada", archivedOn: null },
      { id: "old", archivedOn: "2030-01-02" },
    ],
    invoices: [
      { coupleId: "ada", status: "sent" as const },
      { coupleId: "old", status: "void" as const },
      { coupleId: "old", status: "paid" as const },
    ],
    meetings: [{ coupleId: "ada" }, { coupleId: "old" }],
    proposals: [{ coupleId: "old" }, { coupleId: "ada" }],
  };
  const b = withoutArchived(book);

  it("leaves archived couples out, with everything that belongs to them", () => {
    expect(b.couples.map((c) => c.id)).toEqual(["ada"]);
    expect(b.meetings).toEqual([{ coupleId: "ada" }]);
    expect(b.proposals).toEqual([{ coupleId: "ada" }]);
  });

  it("keeps paid invoices in the money figures", () => {
    expect(b.invoices).toEqual([
      { coupleId: "ada", status: "sent" },
      { coupleId: "old", status: "paid" },
    ]);
  });

  it("lists the archived couples for restoring", () => {
    expect(b.archived.map((c) => c.id)).toEqual(["old"]);
  });
});
