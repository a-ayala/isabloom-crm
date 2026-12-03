# A Couple is a Binder, filed in plain Folders

ADR 0008 put the CRM in Folders of Papers, but kept the old model underneath: a Client with a Wedding beside it, Folders that were Stages, and "Move to …?" prompts that walked the Wedding along a pipeline. Verity doesn't work like that. She keeps a filing cabinet: a binder for each couple, filed in a drawer for where she is with them, moved between drawers when she decides to. This supersedes the parts of ADR 0008 about Clients, Stages and prompts.

## The model

**A Couple is the record and the Binder.** There is no Client and no separate Wedding. A Couple holds their names, how to reach them, who is paying, the date and venue, the Budget and where they came from. Businesses and Individuals come back later as records of their own, not as a generic Client.

**A Folder is a drawer, not a Stage.** The Folders are Enquiring, Prospect, Booked, Done and Lost. They are plain: each shows how many Couples it holds and what they are worth and have paid. Verity moves a Couple to any Folder at any time. Nothing moves a Couple for her, and nothing asks her to. The `stage_prompts` table and the prompts are gone.

**Lost is a Folder.** Moving a Couple to Lost keeps a Lost reason and a note; moving them out clears both. A Lost Couple's money no longer counts as expected.

**The Binder opens on its contents.** Before the Papers, the Binder shows what isn't a Paper: the Couple's details, their money (Value, Budget, Invoiced, Paid, Waiting, Still to invoice) and their Meetings.

**Meetings hang off the Couple.** They are on the calendar and in the contents, but they are not Papers.

**Papers are what's in the Binder.** The kinds are Enquiry, Note, Proposal, Invoice, Day sheet and Link, and each shows itself as what it is. An Enquiry is the message they first sent. A Link is an address and a title, such as their Pinterest board. More kinds (files, inspiration) can come later, each with its own table under the shared envelope in `papers`.

## Considered

Keeping Client as the record and Couple as its work: turned down. Verity only has couples for now, and a Client in between made every page one step further from the binder she thinks in.

Keeping Folders as Stages with the prompts switched off: turned down. As long as the Folders were Stages, the code kept treating them as a pipeline (what comes next, what to suggest).

## Consequences

Migration 0013 makes a Couple from each Wedding and its Client, keeping the Wedding's id. Lost Weddings go to Lost with their reason; Enquiry goes to Enquiring; Consultation and Proposal go to Prospect; Booked and Done stay. A Client's notes become a Note titled "About them", and each "Their enquiry" note becomes an Enquiry. Meeting envelopes are dropped and Meetings keep their own ids. The tables are rebuilt beside the old ones and renamed, with foreign keys deferred, so no cascade deletes anything.

Insights keeps its stored kind, `booked_wedding`, so earlier Snapshots stay valid.
