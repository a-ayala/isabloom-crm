# Canva copy: filling the proposal design from the CRM

The Florist designs the Proposal she sends in Canva. The goal is a "Make the Canva copy" button on a Proposal that opens a new Canva design, already filled with that Couple's names, date, venue, Palette words, Sections, Fees and sums, for her to finish (photos, swatches, mood board) and send.

## Which Canva API

The Canva MCP connector only runs inside Claude, so the Worker can't use it. The Worker calls the **Canva Connect REST API** (`https://api.canva.com/rest/v1`) with plain `fetch`:

| Step | Endpoint | Scope |
| --- | --- | --- |
| Sign in once (OAuth 2.0, code flow with PKCE, from the Worker) | `POST /oauth/token` | |
| Read the template's fields | `GET /brand-templates/{id}/dataset` | `brandtemplate:meta:read`, `brandtemplate:content:read` |
| Make the filled design | `POST /autofills`, then poll `GET /autofills/{jobId}` | `design:content:write` |
| Optional: a PDF of it | `POST /exports`, then poll `GET /exports/{jobId}` | `design:content:read` |
| Optional: photos into image fields | `POST /url-asset-uploads` | `asset:write` |

Refresh tokens are single-use: each refresh returns a new one, which the Worker must store before using the access token (one row in D1, secret in Wrangler).

Not possible through Connect: adding or removing pages, or setting a shape's colour. So the template has a fixed number of Section slots (unused ones are blanked for her to delete), and Palette swatches stay a manual step. A Canva App (Apps SDK) running inside the editor could do both later, but it is a bigger build and not needed to start.

## Setting it up

The CRM signs in to Canva as Aidan, and the template and the filled designs live in his account.

1. **A Canva plan with Brand templates** on Aidan's account (Pro, Teams or Enterprise), with multi-factor authentication on. Autofill only works from a Brand template.
2. **The Canva app** ("Users signed in with Canva"), made from Aidan's account in the Developer Portal:
   - Redirect URLs: `https://isabloom-crm-staging.aidanayala.dev/canva/callback`, `https://isabloom-crm.aidanayala.dev/canva/callback` and `http://127.0.0.1:4321/canva/callback`.
   - Scopes: `brandtemplate:meta:read`, `brandtemplate:content:read`, `design:meta:read`, `design:content:write`.
3. **The base design (`DAHctOvWzTA`) published as a Brand template**, with its text boxes connected to the fields below (Canva editor → Apps → Bulk create / Data autofill). Fields the template lacks are left out; the template needs at least one.
4. **Three secrets on each Worker** (`isabloom-crm-staging` and `isabloom-crm`), and in `.dev.vars` locally: `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET` and `CANVA_BRAND_TEMPLATE_ID` (the Brand template's ID, not the design's).
5. **Connect Canva** once in the CRM's Settings. Connecting needs only the client ID and secret; the Canva copy also needs the template ID.

## Security

- **Who can connect:** every Canva route sits behind Cloudflare Access like the rest of the CRM. With sign-in off (staging's open mode, never live), anyone with the link can connect or disconnect Canva, as they can change everything else there; that's accepted for development.
- **OAuth:** code flow with PKCE (S256, a 64-byte random verifier) and a 32-byte random state. Both are kept in HttpOnly, SameSite=Lax cookies on `/canva` for ten minutes and deleted on the way back. A callback whose state doesn't match is refused. Canva's error text is never shown or logged.
- **Tokens at rest:** stored in the `settings` table (`canva_access_token`, `canva_refresh_token`, `canva_expires_at`), encrypted with AES-GCM under a key derived (HKDF) from `CANVA_CLIENT_SECRET`, so a database export holds nothing usable on its own. Rotating the client secret makes them unreadable, and Canva is connected again. They are never put on a page or logged.
- **Renewal:** when under five minutes are left. Refresh tokens work once, so the new sign-in is saved before it is used. If two requests renew at once, the loser uses the winner's sign-in. A refused renewal asks to connect again.
- **Disconnect:** Settings → Disconnect revokes the refresh token at Canva, which revokes every token made from it and the consent, then forgets the sign-in.
- **Scopes:** only `brandtemplate:meta:read`, `brandtemplate:content:read`, `design:meta:read` and `design:content:write`. There's no asset, folder or user scope.
- **Forms:** Astro's origin check refuses cross-site form posts, and the Access cookie isn't sent on them anyway.
- **What Canva receives:** the Proposal's text (names, date, venue, sections and prices), which is the point. Nothing else from the CRM.

## How it runs

- `GET /canva/connect` makes a PKCE pair and a state, keeps them in ten-minute cookies on `/canva`, and sends the Florist to Canva.
- `GET /canva/callback` checks the state, swaps the code for a sign-in and keeps it.
- "Make the Canva copy" on a Proposal saves the editor, then `makeCanvaCopy` (`src/app/canva.ts`) reads the template's fields, fills a new design with `POST /autofills`, waits up to 20 seconds for it, and keeps its link on the Proposal. A Proposal that already links to a design keeps it: clear the link to make a new copy.

## The template's fields

The base design is Aidan's "Proposal Template" (8 landscape A4 pages): a cover; The Style, The Colour Palette and The Flowers; four pages of Sections under headings (The Bridal Party & Groomsmen, The Ceremony, The Reception), one or two to a page with photos; The Mood Board; and The Summary.

Defined in `src/core/canva-copy.ts`. All are text, and each is one text box. Autofill gives a box one style, so a Section's prices sit in its body as plain text: a separate price box can't move down when the description is longer than the template's, and would overlap it.

| Field | Filled with | In the template |
| --- | --- | --- |
| `name_1`, `name_2` | The headline names, split at "&" or "and" | "Couple name one", "Couple name two" (cover) |
| `date` | "6th October, 2026" | Cover date |
| `venue` | The Venue | "venue name" (cover) |
| `palette` | The Colour palette's words ("In words") | The Colour Palette's text (page 2) |
| `section_1_title` … `section_6_title` | Each Section's title, in order | "Section One", "The Bridesmaids Bouquets (4)", "The Flower Girl", "The Buttonholes (5)", "The Ceremony Table", "The Tables (4)" |
| `section_1_body` … `section_6_body` | Its description, then each Option's words and price, a blank line between each; once one is chosen, only that one | The text under each title |
| `summary_items` | Each Fee's label, then "Arrangements", one a line | Summary, first column |
| `summary_prices` | Each Fee's price, then the Sections already settled, one a line | Summary, second column |
| `summary_notes` | "*excluding The Tables (4)" on the Arrangements line while a choice is open, else blank | Summary, third column |
| `total` | Proposal total, or "TBC" while a choice is open | Next to "Total" |
| `payment_terms` | "* A deposit of 10% is payable to secure your booking", then "* The remaining balance would be due on or before 6th September 2026" (a month before the day) | Under the total |

The three summary columns are anchored to their bottom edge, so extra Fees grow up towards the heading and the rows stay level with "Total". Sections past the sixth are named back (`leftOut`) so the page can tell her to add them by hand.

### Left as they are in the template, for now

The CRM doesn't hold these yet, so they stay as the template has them for the Florist to write:

- **The Style** and **The Flowers** text on page 2.
- **Page headings** that group Sections (The Ceremony, The Reception).
- **The per-item price** in brackets, "£300 (£75 per bridesmaid)": an Option has no quantity.
- The summary's **Notes**. A footnote under a price ("*can be moved to reception table") can go in the Option's words.
- Photos, the mood board and the swatch colours. Swatches are shapes, and autofill fills only text and images, so the template has grey placeholder squares for her to recolour.
