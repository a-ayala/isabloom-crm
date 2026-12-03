---
name: domain-language
description: Isabloom's glossary (CONTEXT.md) and decision records (docs/adr). Use when naming a concept in code, page copy or a spec, when a term is new or ambiguous, or when a choice may deserve an ADR.
---

# Domain language

`CONTEXT.md` at the repo root is the only glossary. The book is one bounded context: one Florist, one app, one vocabulary, with its terms under the `People`, `The Studio`, `Weddings`, `Proposals` or `Money` heading. Insights (`src/insights`) is a second, separate context by decision (`docs/adr/0004-insights-is-its-own-context.md`): its terms (Snapshot, Insight) sit under their own `Insights` heading, it reads the book but nothing in the book reads it, and its words never appear in the book's code, pages or specs. There is no `CONTEXT-MAP.md` and no per-folder glossary.

The glossary word is the word everywhere: TypeScript names in `src/core`, labels and messages on the pages, Gherkin in `e2e/features`, commit messages. Read an entry's `_Avoid_` line before you name anything. The pairs people slip on most:

- Enquiry, not lead: a Wedding at its first Stage, with its Client from the start. A Client, not a customer. The Florist, not the user or admin.
- Paper, not document or file: something the CRM makes and keeps in a Client's folder (Note, Meeting, Proposal, Invoice, Day sheet). Folder, not column or status.
- Wedding, not job or booking. Meeting, not consultation: an Initial consultation is one Purpose of a Meeting.
- Stage for Weddings, never status. Lost is an outcome kept beside the Stage, never a Stage.
- Proposal, not quote. Section, Option and Fee, not line item, variant or extra. Value is always the Proposal's total.
- Deposit, Final balance and Extra are kinds of Invoice. Unpaid and Overdue are worked out from a sent Invoice and its due date, never stored.

Code spellings that stay as they are: an Invoice's stored `status` is `draft | sent | paid | void`, shown as Draft, Unpaid, Overdue, Paid or Void.

## When a term comes up

1. Look it up in `CONTEXT.md`. If the word in the request or code is listed under some entry's `_Avoid_`, switch to the canonical term and tell the human which word you used and why.
2. If it is a new concept, or the request stretches an existing one, test it on a concrete Isabloom case before writing anything. For example: a Wedding lost after its Deposit was paid, a Proposal that grows after the Final balance was invoiced, an Enquiry lost and later reopened. Check the rule in `src/core` agrees; when it doesn't, show the human the contradiction and ask which is right.
3. Write the entry as soon as the meaning settles, in the same change as the code that uses it (commit `6ef1e9f` added **Venue** and **Budget** next to their code, and the **Insights** section with its ADR). The entry is done when it has:

   ```md
   **Term**:
   One or two sentences saying what it is, including any rule the Florist would state herself.
   _Avoid_: the synonyms people will reach for
   ```

   A rule the Florist would say out loud belongs in the entry ("The Final balance is the Value less everything already invoiced"). Tables, columns, function names and page layout belong in the code and stay out of the glossary. Leave out general programming words too; only Isabloom's own concepts get an entry.

## ADRs

ADRs live in `docs/adr/` as `NNNN-kebab-title.md`, numbered one past the highest file there. Read `0003-core-computes-pages-display.md` for the house shape:

- The `#` title is the decision itself, as a sentence ("The core computes every status and amount; pages only display").
- One paragraph says what was decided and why, naming the alternative that was turned down.
- Add `## Consequences` only when the effects downstream are not obvious. Skip status frontmatter and template sections.

Write an ADR only when all three hold:

1. **Hard to reverse**: changing it later costs real work (a stack choice, the auth model, where rules live).
2. **Surprising without context**: a future reader would want to "fix" it. Examples: Overdue is never stored; the browser holds no totals.
3. **A real trade-off**: there was a genuine alternative.

Likely candidates here: storing a state that is worked out today, splitting off another bounded context (as 0004 did for Insights), adding file storage (which reverses part of 0001), or letting a route skip the Access check (0002).

Suggest the ADR to the human in a line or two and write it once they agree. To reverse a decision, write a new ADR that names the one it replaces, and add a line to the old one pointing at the new one.
