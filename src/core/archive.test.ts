import { describe, expect, it } from "vitest";
import { checkArchive, withoutArchived } from "./index";

describe("archiving", () => {
  it("refuses a wedding or client with an invoice still outstanding", () => {
    expect(() => checkArchive("wedding", [{ status: "paid" }, { status: "draft" }])).toThrow(
      "Settle this wedding's invoices before archiving: void any drafts, and mark sent ones paid or void.",
    );
    expect(() => checkArchive("client", [{ status: "sent" }])).toThrow("Settle this client's invoices before archiving");
  });

  it("allows one whose invoices are all paid or void", () => {
    expect(() => checkArchive("wedding", [])).not.toThrow();
    expect(() => checkArchive("wedding", [{ status: "void" }, { status: "paid" }])).not.toThrow();
  });
});

describe("the book without archived records", () => {
  const book = {
    clients: [
      { id: "ada", archivedOn: null },
      { id: "old", archivedOn: "2030-01-01" },
    ],
    weddings: [
      { id: "w1", clientId: "ada", archivedOn: null },
      { id: "test", clientId: "ada", archivedOn: "2030-01-02" },
      { id: "olds", clientId: "old", archivedOn: null },
    ],
    invoices: [
      { weddingId: "w1", status: "sent" as const },
      { weddingId: "test", status: "void" as const },
      { weddingId: "olds", status: "paid" as const },
    ],
    meetings: [{ weddingId: "w1" }, { weddingId: "olds" }],
    proposals: [{ weddingId: "test" }, { weddingId: "w1" }],
  };
  const b = withoutArchived(book);

  it("leaves archived clients and weddings out, with everything that belongs to them", () => {
    expect(b.clients.map((c) => c.id)).toEqual(["ada"]);
    expect(b.weddings.map((w) => w.id)).toEqual(["w1"]);
    expect(b.meetings).toEqual([{ weddingId: "w1" }]);
    expect(b.proposals).toEqual([{ weddingId: "w1" }]);
  });

  it("keeps paid invoices in the money figures", () => {
    expect(b.invoices).toEqual([
      { weddingId: "w1", status: "sent" },
      { weddingId: "olds", status: "paid" },
    ]);
  });

  it("lists what was archived for restoring, a client's weddings coming back with them", () => {
    expect(b.archived.clients.map((c) => c.id)).toEqual(["old"]);
    expect(b.archived.weddings.map((w) => w.id)).toEqual(["test"]);
  });
});
