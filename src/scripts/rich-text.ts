// The rich text editor: every <textarea data-rich> becomes a Tiptap editor with a small
// toolbar (bold, italic, lists, a link). The text area stays in the form, hidden, and holds
// the editor's HTML, so forms and autosave post it as before; the server cleans it
// (src/lib/rich-text.ts). Without JavaScript the plain text area is used instead.
import { Editor } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import StarterKit from "@tiptap/starter-kit";

const looksLikeHtml = (s: string) => /<[a-z][^>]*>/i.test(s);
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Text saved before the editor existed is plain: keep its paragraphs and line breaks. */
const asHtml = (s: string) =>
  looksLikeHtml(s) ? s : s.split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");

type Tool = { label: string; title: string; run: (e: Editor) => void; active: (e: Editor) => boolean };
const TOOLS: Tool[] = [
  { label: "B", title: "Bold", run: (e) => e.chain().focus().toggleBold().run(), active: (e) => e.isActive("bold") },
  { label: "I", title: "Italic", run: (e) => e.chain().focus().toggleItalic().run(), active: (e) => e.isActive("italic") },
  { label: "•", title: "Bulleted list", run: (e) => e.chain().focus().toggleBulletList().run(), active: (e) => e.isActive("bulletList") },
  { label: "1.", title: "Numbered list", run: (e) => e.chain().focus().toggleOrderedList().run(), active: (e) => e.isActive("orderedList") },
  {
    label: "Link",
    title: "Link",
    run: (e) => {
      if (e.isActive("link")) return void e.chain().focus().unsetLink().run();
      const href = window.prompt("Link to (https://…)")?.trim();
      if (href) e.chain().focus().extendMarkRange("link").setLink({ href }).run();
    },
    active: (e) => e.isActive("link"),
  },
];

let count = 0;
function enhance(area: HTMLTextAreaElement) {
  if (area.dataset.richReady) return;
  area.dataset.richReady = "";
  const label = area.id ? document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(area.id)}"]`) : null;
  const labelId = label ? (label.id ||= `rich-label-${++count}`) : null;

  const box = document.createElement("div");
  box.className = "rich";
  const bar = document.createElement("div");
  bar.className = "rich-bar";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Formatting");
  const mount = document.createElement("div");
  box.appendChild(bar);
  box.appendChild(mount);
  area.insertAdjacentElement("afterend", box);
  area.hidden = true;

  const editor = new Editor({
    element: mount,
    content: asHtml(area.value),
    extensions: [
      StarterKit.configure({ heading: false, blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false, underline: false, link: { openOnClick: false, autolink: true, defaultProtocol: "https" } }),
      Placeholder.configure({ placeholder: area.placeholder || "" }),
    ],
    editorProps: {
      attributes: { class: "rich-body", role: "textbox", "aria-multiline": "true", ...(labelId ? { "aria-labelledby": labelId } : {}) },
    },
    onUpdate: ({ editor }) => {
      area.value = editor.isEmpty ? "" : editor.getHTML();
      area.dispatchEvent(new Event("input", { bubbles: true }));
    },
  });

  // The label now names the editor, and clicking it puts the cursor there.
  if (label) {
    label.removeAttribute("for");
    label.addEventListener("click", () => editor.commands.focus());
  }

  const buttons = TOOLS.map((tool) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = tool.label;
    b.title = tool.title;
    b.setAttribute("aria-label", tool.title);
    b.addEventListener("mousedown", (ev) => ev.preventDefault());
    b.addEventListener("click", () => tool.run(editor));
    bar.appendChild(b);
    return { b, tool };
  });
  const refresh = () => buttons.forEach(({ b, tool }) => b.setAttribute("aria-pressed", String(tool.active(editor))));
  editor.on("transaction", refresh);
  refresh();
}

const enhanceAll = (root: Document | HTMLElement) => root.querySelectorAll<HTMLTextAreaElement>("textarea[data-rich]").forEach(enhance);
enhanceAll(document);
// The proposal editor adds sections as the Florist works: enhance their descriptions too.
new MutationObserver((changes) => {
  for (const c of changes) c.addedNodes.forEach((n) => n instanceof HTMLElement && enhanceAll(n));
}).observe(document.body, { childList: true, subtree: true });
