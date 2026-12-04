# The Proposal pages' fonts and pictures

The Proposal pages (`/proposals/<id>/pages`) are drawn in the design of the Florist's Canva template. They pick up whatever is in this folder when the app is built, by file name:

| File | Used for | What is there now |
| --- | --- | --- |
| `fonts/heading.woff2` | Page headings, the cover's date and venue (Canva font `YALBszUSD-E`) | Alice |
| `fonts/body.woff2`, `fonts/body-bold.woff2`, `fonts/body-italic.woff2` | Section text, prices (bold), small print (Canva font `YACgEXvxf8Q`) | Lora 400, 700, 400 italic |
| `fonts/names.woff2` | The couple's names on the cover (Canva font `YAE2gr0Mbng`) | Alex Brush |
| `fonts/summary.woff2`, `fonts/summary-bold.woff2` | The summary's rows and total (Canva font `YACgEZ1cb1Q`) | Not known yet: Arial, from the computer |
| `logo.svg` or `logo.png` | The logo on the cover and the summary | `public/brand/isabloom-logo.svg` |
| `sprig.svg` or `sprig.png` | The sage-green sprig in the top-left and bottom-right corners of every page, and the bottom-left of the summary, placed and turned as in the Canva template | The Isabloom foliage, upright with the stem at the bottom |

To change a font, replace the file of the same name (`.woff2`, `.woff`, `.ttf` or `.otf` all work) and deploy. The licence must allow embedding the font in a PDF.

Alice, Lora and Alex Brush are Google Fonts under the SIL Open Font License 1.1 (files from Fontsource), which allows embedding them in a PDF.
