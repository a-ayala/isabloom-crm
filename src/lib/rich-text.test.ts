import { describe, expect, it } from "vitest";
import { cleanRichText, richTextExcerpt, richTextHtml } from "./rich-text";

describe("rich text", () => {
  it("keeps the editor's own formatting", () => {
    expect(cleanRichText("<p><strong>Peonies</strong> and <em>roses</em></p><ul><li>No lilies</li></ul>")).toBe(
      "<p><strong>Peonies</strong> and <em>roses</em></p><ul><li>No lilies</li></ul>",
    );
  });

  it("drops scripts, styles and anything it doesn't know", () => {
    expect(cleanRichText('<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=y></p><style>p{}</style>')).toBe("<p>Hi</p>");
  });

  it("opens links in a new tab and refuses javascript: links", () => {
    expect(cleanRichText('<p><a href="https://www.canva.com/">Design</a></p>')).toBe(
      '<p><a href="https://www.canva.com/" target="_blank" rel="noopener noreferrer">Design</a></p>',
    );
    expect(cleanRichText('<p><a href="javascript:alert(1)">x</a></p>')).toBe("<p><a>x</a></p>");
  });

  it("treats an empty editor as nothing, and keeps plain text as it is", () => {
    expect(cleanRichText("<p></p>")).toBeNull();
    expect(cleanRichText("   ")).toBeNull();
    expect(cleanRichText("Loves peonies.\nNo lilies.")).toBe("Loves peonies.\nNo lilies.");
  });

  it("shows plain text safely, with its line breaks", () => {
    expect(richTextHtml("Peonies & roses, 5 < 6\nNo lilies\n\nSecond")).toBe("<p>Peonies &amp; roses, 5 &lt; 6<br>No lilies</p><p>Second</p>");
    expect(richTextHtml(null)).toBe("");
  });

  it("gives the start of a note as plain words, for an Entry's tile", () => {
    expect(richTextExcerpt("<p><strong>Peonies</strong> &amp; roses</p><ul><li>No lilies</li></ul>", 80)).toBe("Peonies & roses No lilies");
    expect(richTextExcerpt("A long line of plain text", 10)).toBe("A long li…");
    expect(richTextExcerpt(null, 10)).toBe("");
  });
});
