import { describe, expect, it } from "vitest";
import { binderPapers, linkTitle, linkUrl, noteTitle, PAPER_KINDS, type PaperBook } from "./index";

const paper = (id: string, kind: PaperBook["papers"][number]["kind"], createdAt: string, over: Partial<PaperBook["papers"][number]> = {}): PaperBook["papers"][number] => ({
  id,
  coupleId: "c1",
  kind,
  title: null,
  createdAt,
  updatedAt: createdAt,
  ...over,
});

describe("the papers in a couple's binder", () => {
  const book: PaperBook = {
    papers: [
      paper("day", "day", "2030-04-01T09:00:00Z"),
      paper("enquiry", "enquiry", "2030-01-01T09:00:00Z"),
      paper("palette", "note", "2030-01-05T09:00:00Z", { title: "Palette" }),
      paper("proposal", "proposal", "2030-01-20T09:00:00Z"),
      paper("deposit", "invoice", "2030-02-01T09:00:00Z"),
      paper("board", "link", "2030-01-06T09:00:00Z"),
      paper("someone-else", "note", "2030-01-02T09:00:00Z", { coupleId: "c2" }),
      paper("missing", "note", "2030-01-03T09:00:00Z"),
    ],
    enquiries: [{ id: "enquiry", message: "<p>About 40 guests.</p>" }],
    notes: [
      { id: "palette", body: "<p>Peach and sage.</p>" },
      { id: "someone-else", body: null },
    ],
    proposals: [{ id: "proposal", sentOn: "2030-01-21" }],
    invoices: [{ id: "deposit", number: "INV-1001", kind: "deposit", status: "paid", amountPence: 40000, dueOn: "2030-02-15" }],
    daySheets: [{ id: "day", ceremonyTime: "13:00" }],
    links: [{ id: "board", url: "https://www.pinterest.com/hart/flowers" }],
  };

  it("are the kinds the app makes: their enquiry, notes, the proposal, invoices, the day sheet and links", () => {
    expect(PAPER_KINDS).toEqual(["enquiry", "note", "proposal", "invoice", "day", "link"]);
  });

  it("are listed in the order they were made, each with its own facts", () => {
    const papers = binderPapers("c1", book);
    expect(papers.map((p) => p.id)).toEqual(["enquiry", "palette", "board", "proposal", "deposit", "day"]);
    expect(papers[0]).toMatchObject({ kind: "enquiry", message: "<p>About 40 guests.</p>" });
    expect(papers[1]).toMatchObject({ kind: "note", title: "Palette", body: "<p>Peach and sage.</p>" });
    expect(papers[2]).toMatchObject({ kind: "link", title: "pinterest.com", url: "https://www.pinterest.com/hart/flowers" });
    expect(papers[3]).toMatchObject({ kind: "proposal", sentOn: "2030-01-21" });
    expect(papers[4]).toMatchObject({ kind: "invoice", number: "INV-1001", invoiceKind: "deposit", status: "paid", amountPence: 40000 });
    expect(papers[5]).toMatchObject({ kind: "day", ceremonyTime: "13:00" });
  });

  it("leave out another couple's papers, and a paper whose record has gone", () => {
    expect(binderPapers("c2", book).map((p) => p.id)).toEqual(["someone-else"]);
    expect(binderPapers("c1", book).some((p) => p.id === "missing")).toBe(false);
  });
});

describe("a note's title", () => {
  it("is what the Florist called it, or Untitled note", () => {
    expect(noteTitle("  Flowers they love ")).toBe("Flowers they love");
    expect(noteTitle(" ")).toBe("Untitled note");
    expect(noteTitle(null)).toBe("Untitled note");
  });
});

describe("a link", () => {
  it("is a web address, with https:// added when it is left off", () => {
    expect(linkUrl(" https://pin.it/abc ")).toBe("https://pin.it/abc");
    expect(linkUrl("www.pinterest.com/hart")).toBe("https://www.pinterest.com/hart");
  });

  it("refuses a blank or made-up address", () => {
    expect(() => linkUrl(" ")).toThrow("Paste the link's address.");
    expect(() => linkUrl("not a link")).toThrow("That doesn't look like a web address.");
    expect(() => linkUrl("localhost")).toThrow("That doesn't look like a web address.");
  });

  it("is titled by the Florist, or by the site it points to", () => {
    expect(linkTitle(" Their Pinterest ", "https://www.pinterest.com/hart")).toBe("Their Pinterest");
    expect(linkTitle(null, "https://www.pinterest.com/hart")).toBe("pinterest.com");
  });
});
