import { describe, expect, it } from "vitest";
import { binderEntries, filterBinder, linkTitle, linkUrl, noteTitle, ENTRY_KINDS, type BinderEntry, type EntryBook } from "./index";

const entry = (id: string, kind: EntryBook["entries"][number]["kind"], createdAt: string, over: Partial<EntryBook["entries"][number]> = {}): EntryBook["entries"][number] => ({
  id,
  coupleId: "c1",
  kind,
  title: null,
  createdAt,
  updatedAt: createdAt,
  ...over,
});

describe("the entries in a couple's binder", () => {
  const book: EntryBook = {
    entries: [
      entry("day", "day", "2030-04-01T09:00:00Z"),
      entry("enquiry", "enquiry", "2030-01-01T09:00:00Z"),
      entry("palette", "note", "2030-01-05T09:00:00Z", { title: "Palette" }),
      entry("proposal", "proposal", "2030-01-20T09:00:00Z"),
      entry("deposit", "invoice", "2030-02-01T09:00:00Z"),
      entry("board", "link", "2030-01-06T09:00:00Z"),
      entry("someone-else", "note", "2030-01-02T09:00:00Z", { coupleId: "c2" }),
      entry("missing", "note", "2030-01-03T09:00:00Z"),
    ],
    enquiries: [{ id: "enquiry", message: "<p>About 40 guests.</p>" }],
    notes: [
      { id: "palette", body: "<p>Peach and sage.</p>" },
      { id: "someone-else", body: null },
    ],
    proposals: [{ id: "proposal", paletteColours: ["#f2c4a6", "#a3ad94"] }],
    invoices: [{ id: "deposit", number: "INV-1001", kind: "deposit", status: "paid", amountPence: 40000, dueOn: "2030-02-15" }],
    daySheets: [{ id: "day", ceremonyTime: "13:00" }],
    links: [{ id: "board", url: "https://www.pinterest.com/hart/flowers" }],
  };

  it("are the kinds the app makes: their enquiry, notes, the proposal, invoices, the day sheet and links", () => {
    expect(ENTRY_KINDS).toEqual(["enquiry", "note", "proposal", "invoice", "day", "link"]);
  });

  it("are listed most recently made first, each with its own facts", () => {
    const entries = binderEntries("c1", book);
    expect(entries.map((p) => p.id)).toEqual(["day", "deposit", "proposal", "board", "palette", "enquiry"]);
    expect(entries[0]).toMatchObject({ kind: "day", ceremonyTime: "13:00" });
    expect(entries[1]).toMatchObject({ kind: "invoice", number: "INV-1001", invoiceKind: "deposit", status: "paid", amountPence: 40000 });
    expect(entries[2]).toMatchObject({ kind: "proposal", paletteColours: ["#f2c4a6", "#a3ad94"] });
    expect(entries[3]).toMatchObject({ kind: "link", title: "pinterest.com", url: "https://www.pinterest.com/hart/flowers" });
    expect(entries[4]).toMatchObject({ kind: "note", title: "Palette", body: "<p>Peach and sage.</p>" });
    expect(entries[5]).toMatchObject({ kind: "enquiry", message: "<p>About 40 guests.</p>" });
  });

  it("put an entry changed since at the front, as if it were new", () => {
    const changed = { ...book, entries: book.entries.map((e) => (e.id === "palette" ? { ...e, updatedAt: "2030-05-01T09:00:00Z" } : e)) };
    expect(binderEntries("c1", changed).map((p) => p.id)).toEqual(["palette", "day", "deposit", "proposal", "board", "enquiry"]);
  });

  it("leave out another couple's entries, and an entry whose record has gone", () => {
    expect(binderEntries("c2", book).map((p) => p.id)).toEqual(["someone-else"]);
    expect(binderEntries("c1", book).some((p) => p.id === "missing")).toBe(false);
  });
});

describe("filtering a binder by kind", () => {
  const sheet = (id: string, kind: "note" | "invoice" | "link") => ({ id, kind, createdAt: "2030-01-01T09:00:00Z", updatedAt: "2030-01-01T09:00:00Z", title: id, body: null, url: "https://a.example", number: id, invoiceKind: "extra", status: "draft", amountPence: 1, dueOn: null }) as unknown as BinderEntry;
  const entries = [sheet("i1", "invoice"), sheet("n1", "note"), sheet("i2", "invoice"), sheet("l1", "link")];

  it("offers the kinds the binder holds, in the usual order, with how many of each", () => {
    expect(filterBinder(entries, null).kinds).toEqual([
      { kind: "note", count: 1 },
      { kind: "invoice", count: 2 },
      { kind: "link", count: 1 },
    ]);
  });

  it("shows only the kind picked, and everything for no kind, one it doesn't hold or a made-up one", () => {
    expect(filterBinder(entries, "invoice")).toMatchObject({ kind: "invoice", shown: [{ id: "i1" }, { id: "i2" }] });
    expect(filterBinder(entries, null).shown).toHaveLength(4);
    expect(filterBinder(entries, "proposal")).toMatchObject({ kind: null, shown: entries });
    expect(filterBinder(entries, "flowers").kind).toBeNull();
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
