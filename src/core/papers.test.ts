import { describe, expect, it } from "vitest";
import { folderPapers, noteTitle, PAPER_KINDS, type PaperBook } from "./index";

const paper = (id: string, kind: PaperBook["papers"][number]["kind"], createdAt: string, over: Partial<PaperBook["papers"][number]> = {}): PaperBook["papers"][number] => ({
  id,
  weddingId: "w1",
  kind,
  title: null,
  createdAt,
  updatedAt: createdAt,
  ...over,
});

describe("a wedding's papers", () => {
  const book: PaperBook = {
    papers: [
      paper("day", "day", "2030-04-01T09:00:00Z"),
      paper("enquiry", "note", "2030-01-01T09:00:00Z", { title: "Their enquiry" }),
      paper("first-call", "meeting", "2030-01-05T09:00:00Z"),
      paper("proposal", "proposal", "2030-01-20T09:00:00Z"),
      paper("deposit", "invoice", "2030-02-01T09:00:00Z"),
      paper("someone-else", "note", "2030-01-02T09:00:00Z", { weddingId: "w2" }),
      paper("missing", "meeting", "2030-01-03T09:00:00Z"),
    ],
    notes: [
      { id: "enquiry", body: "<p>About 40 guests.</p>" },
      { id: "someone-else", body: null },
    ],
    meetings: [{ id: "first-call", purpose: "initial_consultation", date: "2030-01-10" }],
    proposals: [{ id: "proposal", sentOn: "2030-01-21" }],
    invoices: [{ id: "deposit", number: "INV-1001", kind: "deposit", status: "paid", amountPence: 40000, dueOn: "2030-02-15" }],
    daySheets: [{ id: "day", ceremonyTime: "13:00" }],
  };

  it("are the kinds the app makes: notes, meetings, the proposal, invoices and the day sheet", () => {
    expect(PAPER_KINDS).toEqual(["note", "meeting", "proposal", "invoice", "day"]);
  });

  it("are listed in the order they were made, each with its own facts", () => {
    const papers = folderPapers("w1", book);
    expect(papers.map((p) => p.id)).toEqual(["enquiry", "first-call", "proposal", "deposit", "day"]);
    expect(papers[0]).toMatchObject({ kind: "note", title: "Their enquiry", body: "<p>About 40 guests.</p>" });
    expect(papers[1]).toMatchObject({ kind: "meeting", purpose: "initial_consultation", date: "2030-01-10" });
    expect(papers[2]).toMatchObject({ kind: "proposal", sentOn: "2030-01-21" });
    expect(papers[3]).toMatchObject({ kind: "invoice", number: "INV-1001", invoiceKind: "deposit", status: "paid", amountPence: 40000 });
    expect(papers[4]).toMatchObject({ kind: "day", ceremonyTime: "13:00" });
  });

  it("leave out another wedding's papers, and a paper whose record has gone", () => {
    expect(folderPapers("w2", book).map((p) => p.id)).toEqual(["someone-else"]);
    expect(folderPapers("w1", book).some((p) => p.id === "missing")).toBe(false);
  });
});

describe("a note's title", () => {
  it("is what the Florist called it, or Untitled note", () => {
    expect(noteTitle("  Flowers they love ")).toBe("Flowers they love");
    expect(noteTitle(" ")).toBe("Untitled note");
    expect(noteTitle(null)).toBe("Untitled note");
  });
});
