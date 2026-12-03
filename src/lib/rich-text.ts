// Rich text: the notes and descriptions the Florist writes with the editor's toolbar (bold,
// italic, lists and links). It is stored as HTML, cleaned on the way in and again on the way
// out, so only these few tags ever reach a page. Text saved before the editor existed is
// plain, and is shown with its line breaks.
import { FilterXSS, safeAttrValue } from "xss";

const filter = new FilterXSS({
  whiteList: { p: [], br: [], strong: [], b: [], em: [], i: [], ul: [], ol: [], li: [], a: ["href"] },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style"],
  // A link opens in a new tab. Its address goes through xss's own check first, which drops
  // anything that isn't a web or mail address (such as javascript:).
  onTagAttr: (tag, name, value) => {
    if (tag !== "a" || name !== "href") return undefined;
    const href = safeAttrValue(tag, name, value, undefined as never);
    return href ? `href="${href}" target="_blank" rel="noopener noreferrer"` : "";
  },
});

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const looksLikeHtml = (s: string) => /<[a-z][^>]*>/i.test(s);

/** Cleans what the editor posted. Plain text is kept as it is; an empty editor is nothing. */
export function cleanRichText(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!looksLikeHtml(trimmed)) return trimmed;
  const clean = filter.process(trimmed);
  return clean.replace(/<p>\s*<\/p>/g, "").trim() || null;
}

/** Safe HTML to show stored rich text, or plain text with its line breaks. */
export function richTextHtml(value: string | null | undefined): string {
  if (!value) return "";
  if (looksLikeHtml(value)) return filter.process(value);
  return value
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** The start of stored rich text as plain words, cut to a length with an ellipsis. */
export function richTextExcerpt(value: string | null | undefined, length: number): string {
  const words = (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return words.length > length ? `${words.slice(0, length - 1).trimEnd()}…` : words;
}
