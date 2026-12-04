# The Proposal pages are made in-house, with a Gallery of her photos

The CRM used to fill her Canva template through Canva's autofill (docs/canva.md). Autofill can't add or remove pages, recolour a shape or give a price its own style, so every Proposal still needed photos, swatches and spare pages done by hand. The CRM now lays out the Proposal pages itself, in the design of that template, and prints them to a PDF.

## How

- **The core plans the pages** (`src/core/proposal-pages.ts`, ADR 0003): the cover, page 2 (the Style, the Colour Palette, the Flowers; always there, always one page), the Sections grouped by Part, and the summary. Two Sections share a page when their words fit half of it. A Section has up to 4 photos (1 fills its space, 2 sit side by side, 3 are one large and two stacked, 4 a 2 × 2 grid); the Flowers have any number, as squares sized to fit.
- **The page draws them** (`/proposals/<id>/pages`) in HTML and CSS: A4 landscape (29.7 × 21 cm), one fixed CSS grid per kind of page, measured on the Canva template, with her fonts (Alice, Lora, Alex Brush) self-hosted from `src/assets/proposal`. The editor previews it as she types.
- **Cloudflare's headless Chrome prints it** (Browser Run's pdf quick action, the `BROWSER` binding) behind a `PdfMaker` port that takes any URL, so other printable pages (an Invoice) can use it. The browser opens the page with her Access sign-in cookie, for that one page. In development a stand-in makes a one-page placeholder.
- **Files are kept in R2** (the `FILES` binding): Gallery photos, shrunk to 2000 pixels in the browser before upload, and the last PDF of each Proposal. This reverses ADR 0001's "no file storage (R2) for now".

## Why not the alternatives

Satori and resvg lay out only with flexbox and make pictures of pages; pdf-lib would mean writing our own text layout; Typst is a second template language whose Workers support is unproven. Printing real HTML in Chrome gives the best fidelity for the least code, and the preview and the PDF are the same page.

## Consequences

- She can no longer place things freely, as in Canva; the layout follows the rules above. The Canva copy stays for a one-off until the PDFs have proved themselves.
- Live needs its own R2 bucket (`isabloom-crm`) before a release deploys. Staging uses `isabloom-crm-staging`.
- `x-frame-options` is `SAMEORIGIN`, not `DENY`, so the editor can frame its preview.
