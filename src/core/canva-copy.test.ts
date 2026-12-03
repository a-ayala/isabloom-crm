import { describe, expect, it } from "vitest";
import { canvaCopy, canvaDesignTitle, canvaSignInFresh, checkCanvaCopy, templateFieldsOnly, CANVA_FEE_SLOTS, CANVA_OPTION_SLOTS, CANVA_SECTION_SLOTS, dateWords, plainText, pounds, type CanvaCopyInput } from "./index";

// The example in the base Proposal Template, as the Florist would enter it.
const tables = {
  title: "The Tables (4)",
  description: "",
  options: [
    { pricePence: 24000, description: "Vase arrangements, made into low, clear glass vases." },
    { pricePence: 24000, description: "Bowl arrangements, made into low, white ceramic bowls." },
    { pricePence: 19200, description: "A selection of clear glass bud vases." },
  ],
  chosen: null,
};
const proposal: CanvaCopyInput = {
  names: "Sam & Alex",
  date: "2026-10-06",
  venue: "Thornbury Castle",
  palette: "<p>A mix of different red tones, including brighter reds, deeper reds, and burgundy</p>",
  sections: [
    { title: "The Bridal Bouquet", description: "<p>A loose, rounded shaped bouquet.</p><p>Tied off with ribbons.</p>", options: [{ pricePence: 10000, description: "" }], chosen: null },
    { title: "The Bridesmaids Bouquets (4)", description: "<p>Smaller and simpler version of the bridal bouquet.</p>", options: [{ pricePence: 30000, description: "" }], chosen: null },
    tables,
  ],
  fees: [{ label: "Delivery + Set up", pricePence: 7500 }],
  depositPercent: 10,
};

describe("the Canva copy", () => {
  it("fills the cover from the headline", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields).toMatchObject({ name_1: "Sam", name_2: "Alex", date: "6th October, 2026", venue: "Thornbury Castle" });
  });

  it("gives each Section its title and plain description, and its Option a price", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields.section_1_title).toBe("The Bridal Bouquet");
    expect(fields.section_1_description).toBe("A loose, rounded shaped bouquet.\nTied off with ribbons.");
    expect(fields.section_1_option_1_price).toBe("£100");
    expect(fields.section_1_option_2_price).toBe("");
  });

  it("lists every Option with its own words until the couple chooses, then only the chosen one", () => {
    const open = canvaCopy(proposal).fields;
    expect([open.section_3_option_1_price, open.section_3_option_2_price, open.section_3_option_3_price]).toEqual(["£240", "£240", "£192"]);
    expect(open.section_3_option_3_description).toBe("A selection of clear glass bud vases.");
    const chosen = canvaCopy({ ...proposal, sections: [{ ...tables, chosen: 2 }] }).fields;
    expect(chosen.section_1_option_1_description).toBe("A selection of clear glass bud vases.");
    expect(chosen.section_1_option_1_price).toBe("£192");
    expect(chosen.section_1_option_2_price).toBe("");
  });

  it("blanks the slots past the last Section and Fee", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields.section_4_title).toBe("");
    expect(fields[`section_${CANVA_SECTION_SLOTS}_option_1_price`]).toBe("");
    expect(fields.fee_2_label).toBe("");
    expect(Object.keys(fields)).toHaveLength(5 + CANVA_SECTION_SLOTS * (2 + CANVA_OPTION_SLOTS * 2) + CANVA_FEE_SLOTS * 2 + 5);
  });

  it("sums the settled Sections and notes the open ones, as her summary does", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields).toMatchObject({
      fee_1_label: "Delivery + Set up",
      fee_1_price: "£75",
      arrangements: "£400",
      arrangements_note: "*excluding The Tables (4)",
      total: "TBC",
      deposit_percent: "10%",
      balance_due: "6th September 2026",
    });
  });

  it("gives the total once every choice is made", () => {
    const { fields } = canvaCopy({ ...proposal, sections: [proposal.sections[0]!, { ...tables, chosen: 0 }] });
    expect(fields).toMatchObject({ arrangements: "£340", arrangements_note: "", total: "£415" });
  });

  it("names the Sections that don't fit the template", () => {
    const many = Array.from({ length: CANVA_SECTION_SLOTS + 2 }, (_, i) => ({ title: `Section ${i + 1}`, description: "", options: [], chosen: null }));
    expect(canvaCopy({ ...proposal, sections: many }).leftOut).toEqual([`Section ${CANVA_SECTION_SLOTS + 1}`, `Section ${CANVA_SECTION_SLOTS + 2}`]);
  });

  it("leaves a missing headline blank", () => {
    const { fields } = canvaCopy({ ...proposal, names: "Sam", date: null, venue: null });
    expect(fields).toMatchObject({ name_1: "Sam", name_2: "", date: "", venue: "", balance_due: "" });
  });
});

describe("Canva copy wording", () => {
  it("writes prices the way her proposals do", () => {
    expect([pounds(8500), pounds(125000), pounds(1250)]).toEqual(["£85", "£1,250", "£12.50"]);
  });

  it("writes dates in words", () => {
    expect([dateWords("2027-11-01"), dateWords("2027-11-02"), dateWords("2027-11-03"), dateWords("2027-11-11"), dateWords("2027-11-22")]).toEqual([
      "1st November 2027",
      "2nd November 2027",
      "3rd November 2027",
      "11th November 2027",
      "22nd November 2027",
    ]);
    expect(dateWords("2026-10-06", true)).toBe("6th October, 2026");
  });

  it("turns the editor's rich text into plain text", () => {
    expect(plainText("<p>Roses &amp; <strong>peonies</strong></p><ul><li>One</li><li>Two</li></ul>")).toBe("Roses & peonies\n• One\n• Two");
    expect(plainText("Plain words")).toBe("Plain words");
  });
});

describe("the Canva design", () => {
  it("is named as she names them", () => {
    expect(canvaDesignTitle("Janine", "2027-11-07")).toBe("Janine 7th November 2027");
    expect(canvaDesignTitle(null, null)).toBe("Proposal");
  });

  it("is made once per proposal", () => {
    expect(() => checkCanvaCopy("https://www.canva.com/design/x")).toThrow("Clear its link first");
    expect(() => checkCanvaCopy(null)).not.toThrow();
  });

  it("renews the sign-in when under five minutes are left", () => {
    expect(canvaSignInFresh(10 * 60_000, 0)).toBe(true);
    expect(canvaSignInFresh(4 * 60_000, 0)).toBe(false);
  });

  it("sends only the template's own fields", () => {
    expect(templateFieldsOnly({ a: "1", b: "2" }, ["b", "c"])).toEqual({ b: "2" });
  });
});
