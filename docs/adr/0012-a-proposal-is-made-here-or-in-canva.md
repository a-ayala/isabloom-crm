# A Proposal is made here or in Canva, and the Canva autofill is gone

Once the CRM laid out the Proposal pages itself (ADR 0011), filling her Canva template through Canva's Connect API (sign-in, Brand template, autofill) was a second way of making the same thing, with its own secrets, settings and failure modes. It is removed.

A Proposal is now made one of two ways, chosen at the top of the editor:

- **Here, in the editor**: Sections, Palette, Style, Flowers and Fees; the CRM lays out the Proposal pages and Generate makes the PDF. The total is the Couple's Value.
- **In Canva**: she designs it by hand. The CRM keeps the design's link and the price she types, which is the Couple's Value. Nothing is read from Canva.

## Consequences

- `proposals.made_in` (`editor` or `canva`, default `editor`) and `proposals.canva_price_pence` are added; `canva_url` stays. The Canva sign-in rows in `settings` are deleted. Existing Proposals stay in the editor, so their Value doesn't change.
- The `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET` and `CANVA_BRAND_TEMPLATE_ID` secrets, the Canva developer app and its `/canva/callback` redirect are no longer used.
- A Proposal made in Canva has no Sections on the pages or PDF; its editor fields are kept, hidden, so switching back loses nothing.
