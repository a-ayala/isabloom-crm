import { describe, expect, it } from "vitest";
import { venueKey, venueName } from "./venue";

describe("venues", () => {
  it("treats the same place typed differently as one venue", () => {
    expect(venueKey("The Grove Hotel ")).toBe(venueKey("grove  hotel"));
    expect(venueKey("Kew Gardens")).toBe("kew gardens");
  });

  it("keeps different places apart", () => {
    expect(venueKey("Hampton Barn")).not.toBe(venueKey("Hampton Court"));
  });

  it("tidies a new name and ignores blanks", () => {
    expect(venueName("  Riverside   Hall ")).toBe("Riverside Hall");
    expect(venueName("   ")).toBeNull();
  });
});
