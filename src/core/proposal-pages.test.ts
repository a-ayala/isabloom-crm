import { describe, expect, it } from "vitest";
import { proposalPages, proposalPdfName, readPhotoIds, squareGrid, type ProposalPage, type ProposalPagesInput, type ProposalSection } from "./index";

const section = (title: string, over: Partial<ProposalSection> = {}): ProposalSection => ({
  title,
  description: "<p>A loose, rounded bouquet.</p>",
  options: [{ pricePence: 10000, description: "" }],
  chosen: null,
  ...over,
});

const base: ProposalPagesInput = {
  names: "Sam & Alex",
  date: "2026-10-06",
  venue: "Thornbury Castle",
  style: null,
  flowers: null,
  palette: null,
  paletteColours: [],
  sections: [],
  fees: [{ label: "Delivery + Set up", pricePence: 7500 }],
  depositPercent: 10,
  notes: null,
  stylePhotos: [],
  flowerPhotos: [],
  gallery: ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10"],
};

const kinds = (pages: ProposalPage[]) => pages.map((p) => p.kind);
const sectionPages = (pages: ProposalPage[]) => pages.filter((p) => p.kind === "sections");

describe("the proposal pages", () => {
  it("open with the cover, set out as her template writes it", () => {
    const [cover] = proposalPages(base);
    expect(cover).toEqual({ kind: "cover", names: ["Sam", "Alex"], date: "6th October, 2026", venue: "Thornbury Castle" });
  });

  it("always have the vision page second, and end with the summary", () => {
    expect(kinds(proposalPages(base))).toEqual(["cover", "vision", "summary"]);
  });

  it("show the style, the palette's colours and the flowers on the vision page", () => {
    const pages = proposalPages({ ...base, style: "<p>Rich and romantic.</p>", paletteColours: ["#a70402", "#640003"] });
    expect(pages[1]).toMatchObject({ kind: "vision", style: "<p>Rich and romantic.</p>", palette: null, colours: ["#a70402", "#640003"], flowers: null });
  });

  it("put two short sections on a page, the second mirrored", () => {
    const pages = proposalPages({ ...base, sections: [section("The Bridal Bouquet"), section("The Buttonholes (5)")] });
    const [page] = sectionPages(pages);
    expect(page).toMatchObject({ heading: null, sections: [{ title: "The Bridal Bouquet", size: "half", textSide: "left" }, { title: "The Buttonholes (5)", size: "half", textSide: "right" }] });
    expect(sectionPages(pages)).toHaveLength(1);
  });

  it("add a page for every two short sections", () => {
    const pages = proposalPages({ ...base, sections: ["One", "Two", "Three"].map((t) => section(t)) });
    expect(sectionPages(pages).map((p) => p.kind === "sections" && p.sections.map((s) => s.title))).toEqual([["One", "Two"], ["Three"]]);
  });

  it("start a new page, under its heading, for each part", () => {
    const pages = proposalPages({
      ...base,
      sections: [
        section("The Bridal Bouquet", { part: "The Bridal Party & Groomsmen" }),
        section("The Ceremony Table", { part: "The Ceremony" }),
        section("The Arch", { part: "The Ceremony" }),
      ],
    });
    expect(sectionPages(pages).map((p) => p.kind === "sections" && [p.heading, p.sections.length])).toEqual([
      ["The Bridal Party & Groomsmen", 1],
      ["The Ceremony", 2],
    ]);
  });

  it("give a section with a long description a page of its own", () => {
    const long = `<p>${"A long and low arrangement along the front edge of the table. ".repeat(12)}</p>`;
    const pages = proposalPages({ ...base, sections: [section("Short"), section("The Ceremony Table", { description: long }), section("After")] });
    expect(sectionPages(pages).map((p) => p.kind === "sections" && p.sections.map((s) => `${s.title} ${s.size}`))).toEqual([["Short half"], ["The Ceremony Table whole"], ["After half"]]);
  });

  it("warn when a section is too long even for a whole page", () => {
    const tooLong = `<p>${"Vase arrangements, made into low, clear glass vases, low enough for guests to see over. ".repeat(30)}</p>`;
    const [page] = sectionPages(proposalPages({ ...base, sections: [section("The Tables (4)", { description: tooLong })] }));
    expect(page).toMatchObject({ sections: [{ size: "whole", tooLong: true }] });
  });

  it("show every option with its price, or only the chosen one once the couple has chosen", () => {
    const tables = section("The Tables (4)", {
      description: "",
      options: [
        { pricePence: 24000, description: "Vase arrangements" },
        { pricePence: 19250, description: "Bud vases" },
      ],
    });
    const open = sectionPages(proposalPages({ ...base, sections: [tables] }))[0];
    expect(open).toMatchObject({ sections: [{ options: [{ description: "Vase arrangements", price: "£240" }, { description: "Bud vases", price: "£192.50" }] }] });
    const chosen = sectionPages(proposalPages({ ...base, sections: [{ ...tables, chosen: 1 }] }))[0];
    expect(chosen).toMatchObject({ sections: [{ options: [{ description: "Bud vases", price: "£192.50" }] }] });
  });

  it("show a section that only describes without a price", () => {
    const venue = section("The Venue", { options: [] });
    expect(sectionPages(proposalPages({ ...base, sections: [venue] }))[0]).toMatchObject({ sections: [{ options: [] }] });
  });

  it("sum up the fees and arrangements, with the total, deposit and balance terms", () => {
    const pages = proposalPages({ ...base, sections: [section("The Bridal Bouquet"), section("The Buttonholes (5)", { options: [{ pricePence: 7000, description: "" }] })], notes: "<p>Delivered on the morning.</p>" });
    expect(pages.at(-1)).toEqual({
      kind: "summary",
      rows: [
        { label: "Delivery + Set up", price: "£75", note: null },
        { label: "Arrangements", price: "£170", note: null },
      ],
      total: "£245",
      terms: ["A deposit of 10% is payable to secure your booking", "The remaining balance would be due on or before 6th September 2026"],
      notes: "<p>Delivered on the morning.</p>",
    });
  });

  it("leave the total to be confirmed while a choice is open, and say what is left out", () => {
    const tables = section("The Tables (4)", { options: [{ pricePence: 24000, description: "Vases" }, { pricePence: 19200, description: "Bud vases" }] });
    const summary = proposalPages({ ...base, sections: [section("The Bridal Bouquet"), tables] }).at(-1);
    expect(summary).toMatchObject({ rows: [{ label: "Delivery + Set up" }, { label: "Arrangements", price: "£100", note: "excluding The Tables (4)" }], total: "TBC" });
  });

  it("show a section's photos, leaving out any taken out of the gallery since", () => {
    const [page] = sectionPages(proposalPages({ ...base, sections: [section("Buttonholes", { photos: ["p1", "gone", "p2"] })] }));
    expect(page).toMatchObject({ sections: [{ photos: ["p1", "p2"] }] });
  });

  it("show the style's photos and every flower photo on the vision page, the flowers as squares that fit", () => {
    const vision = proposalPages({ ...base, stylePhotos: ["p1", "p2"], flowerPhotos: ["p3", "p4", "p5", "p6", "p7", "p8"] })[1];
    expect(vision).toMatchObject({ stylePhotos: ["p1", "p2"], flowerPhotos: ["p3", "p4", "p5", "p6", "p7", "p8"], flowerGrid: { columns: 6, size: 150 } });
    const many = proposalPages({ ...base, flowerPhotos: base.gallery })[1];
    expect(many).toMatchObject({ flowerGrid: { columns: 10, size: 92 } });
  });
});

describe("photos picked for a proposal", () => {
  it("are kept in order, each once", () => {
    expect(readPhotoIds(["p2", "p1", "p2", ""], 4, "A section")).toEqual(["p2", "p1"]);
  });

  it("are refused past the most that fit", () => {
    expect(() => readPhotoIds(["a", "b", "c", "d", "e"], 4, "Buttonholes")).toThrow("Buttonholes can have up to 4 photos.");
  });
});

describe("a grid of squares", () => {
  it("fits squares as large as they can be in a box", () => {
    expect(squareGrid(1, 964, 150, 4)).toEqual({ columns: 1, size: 150 });
    expect(squareGrid(12, 964, 150, 4)).toEqual({ columns: 12, size: 76 });
    expect(squareGrid(24, 964, 150, 4)).toEqual({ columns: 12, size: 73 });
  });
});

describe("the proposal PDF's file name", () => {
  it("is the names and the date, as she names her proposals", () => {
    expect(proposalPdfName("Priya & Tom", "2027-08-23")).toBe("Priya & Tom 23rd August 2027.pdf");
    expect(proposalPdfName(null, null)).toBe("Proposal.pdf");
    expect(proposalPdfName("A/B: C", null)).toBe("AB C.pdf");
  });
});
