import { describe, expect, it } from "vitest";
import { readCustomDetails } from "./index";

describe("custom day details", () => {
  it("keeps each label with its value, dropping blank rows", () => {
    expect(
      readCustomDetails([
        { label: " Florist access ", value: "Kitchen door, 7am" },
        { label: "", value: "" },
        { label: "Parking", value: "" },
      ]),
    ).toEqual([
      { label: "Florist access", value: "Kitchen door, 7am" },
      { label: "Parking", value: "" },
    ]);
  });

  it("refuses a value without a label", () => {
    expect(() => readCustomDetails([{ label: "", value: "Side gate" }])).toThrow('Give "Side gate" a label.');
  });
});
