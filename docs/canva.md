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

## What the account needs

1. **A Canva plan with Brand templates** on Aidan's account: Pro, Teams or Enterprise. Autofill only works from a Brand template, not from an ordinary design.
2. **Multi-factor authentication** on Aidan's Canva account.
The CRM signs in to Canva as Aidan, and the template and the filled designs live in his account.

3. **An integration** in Canva's Developer Portal (Settings → Your integrations), made from Aidan's account. A *private* integration needs Canva Enterprise. A *public* one that is never submitted for review can still be authorised by its creator, which is all a one-user CRM needs. Redirect URLs: the staging and live Worker addresses plus `http://127.0.0.1:4321/...` for local work.
4. **The base design (`DAHctOvWzTA`) published as a Brand template** in Aidan's account, with its text boxes connected to the fields below (Canva editor → Apps → Data autofill / Bulk create fields).

## The template's fields

Defined in `src/core/canva-copy.ts`. All are text.

| Field | Filled with |
| --- | --- |
| `name_1`, `name_2` | The headline names, split at "&" or "and" |
| `date` | The wedding date, "7th November 2027" |
| `venue` | The Venue |
| `palette` | The Palette's words |
| `section_1_title` … `section_8_title` | Each Section's title, in order |
| `section_1_description` … `section_8_description` | Its description as plain text |
| `section_1_price` … `section_8_price` | "£85", "£45, £15 each", or one line per Option until one is chosen |
| `fee_1_label` … `fee_4_label`, `fee_1_price` … `fee_4_price` | Each Fee |
| `arrangements` | Sections total, or "TBC" while a choice is open |
| `total` | Proposal total, or "TBC" |
| `deposit` | The suggested Deposit, or "TBC" |
| `balance_due` | A month before the day, "7th October 2027" |

Sections past the eighth are named back (`leftOut`) so the page can tell her to add them by hand.
