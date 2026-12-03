import { describe, expect, it } from "vitest";
import { banners } from "./banner";

const page = new URL("https://crm.example/?notice=Saved.&error=Nope.");

describe("the banners on a page", () => {
  it("show the notice and error when the Florist came from the app", () => {
    expect(banners(page, "https://crm.example/couples/c1")).toEqual({ notice: "Saved.", error: "Nope." });
  });

  it("show nothing for a link from elsewhere, or with no referrer at all", () => {
    expect(banners(page, "https://evil.example/")).toEqual({ notice: null, error: null });
    expect(banners(page, null)).toEqual({ notice: null, error: null });
    expect(banners(page, "not a url")).toEqual({ notice: null, error: null });
  });
});
