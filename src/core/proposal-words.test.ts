import { describe, expect, it } from "vitest";
import { dateWords, optionPriceWords, plainText, pounds, splitNames } from "./index";

describe("how her proposals write things", () => {
  it("writes prices", () => {
    expect([pounds(8500), pounds(125000), pounds(1250)]).toEqual(["£85", "£1,250", "£12.50"]);
  });

  it("writes an option's price, or the whole with the quantity and price each", () => {
    expect(optionPriceWords({ description: "", pricePence: 30000 })).toBe("£300");
    expect(optionPriceWords({ description: "", pricePence: 900, quantity: 10 })).toBe("£90 (10 at £9 each)");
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

  it("splits the couple's names for the cover", () => {
    expect(splitNames("Priya & Tom")).toEqual(["Priya", "Tom"]);
    expect(splitNames("Sam and Alex")).toEqual(["Sam", "Alex"]);
    expect(splitNames("Janine")).toEqual(["Janine"]);
  });
});
