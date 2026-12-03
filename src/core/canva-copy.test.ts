import { describe, expect, it } from "vitest";
import { canvaCopy, CANVA_SECTION_SLOTS, dateWords, plainText, pounds, type CanvaCopyInput } from "./index";

const proposal: CanvaCopyInput = {
  names: "Janine & Alex",
  date: "2027-11-07",
  venue: "Bristol Register Office",
  palette: "<p>Rich reds and burgundy, with a touch of white.</p>",
  sections: [
    { title: "The Bridal Floral Crown", description: "<p>A textured floral crown.</p>", options: [{ pricePence: 8500, description: "" }], chosen: null },
    { title: "The Buttonholes (3)", description: "<p>Bound with ribbon.</p><p>Attached with pearl pins.</p>", options: [{ pricePence: 4500, description: "£15 each" }], chosen: null },
  ],
  fees: [{ label: "Delivery", pricePence: 2500 }],
  depositPercent: 10,
};

describe("the Canva copy", () => {
  it("fills the cover from the headline", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields).toMatchObject({ name_1: "Janine", name_2: "Alex", date: "7th November 2027", venue: "Bristol Register Office" });
  });

  it("gives each Section its title, plain description and price", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields.section_1_title).toBe("The Bridal Floral Crown");
    expect(fields.section_1_price).toBe("£85");
    expect(fields.section_2_description).toBe("Bound with ribbon.\nAttached with pearl pins.");
    expect(fields.section_2_price).toBe("£45, £15 each");
  });

  it("blanks the slots past the last Section and Fee", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields.section_3_title).toBe("");
    expect(fields[`section_${CANVA_SECTION_SLOTS}_price`]).toBe("");
    expect(fields.fee_2_label).toBe("");
    expect(Object.keys(fields)).toHaveLength(5 + CANVA_SECTION_SLOTS * 3 + 4 * 2 + 4);
  });

  it("sums the summary page, with the balance due a month before the day", () => {
    const { fields } = canvaCopy(proposal);
    expect(fields).toMatchObject({ fee_1_label: "Delivery", fee_1_price: "£25", arrangements: "£130", total: "£155", deposit: "£15.50", balance_due: "7th October 2027" });
  });

  it("lists every Option until the couple chooses, and leaves the sums as TBC", () => {
    const bouquet = {
      title: "Bridal bouquet",
      description: "",
      options: [
        { pricePence: 15000, description: "large" },
        { pricePence: 20000, description: "extra large" },
      ],
      chosen: null,
    };
    const open = canvaCopy({ ...proposal, sections: [bouquet] }).fields;
    expect(open.section_1_price).toBe("£150, large\n£200, extra large");
    expect(open.total).toBe("TBC");
    const chosen = canvaCopy({ ...proposal, sections: [{ ...bouquet, chosen: 1 }] }).fields;
    expect(chosen.section_1_price).toBe("£200, extra large");
    expect(chosen.total).toBe("£225");
  });

  it("names the Sections that don't fit the template", () => {
    const many = Array.from({ length: CANVA_SECTION_SLOTS + 2 }, (_, i) => ({ title: `Section ${i + 1}`, description: "", options: [], chosen: null }));
    expect(canvaCopy({ ...proposal, sections: many }).leftOut).toEqual([`Section ${CANVA_SECTION_SLOTS + 1}`, `Section ${CANVA_SECTION_SLOTS + 2}`]);
  });

  it("leaves a missing headline blank", () => {
    const { fields } = canvaCopy({ ...proposal, names: "Janine", date: null, venue: null });
    expect(fields).toMatchObject({ name_1: "Janine", name_2: "", date: "", venue: "", balance_due: "" });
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
  });

  it("turns the editor's rich text into plain text", () => {
    expect(plainText("<p>Roses &amp; <strong>peonies</strong></p><ul><li>One</li><li>Two</li></ul>")).toBe("Roses & peonies\n• One\n• Two");
    expect(plainText("Plain words")).toBe("Plain words");
  });
});
