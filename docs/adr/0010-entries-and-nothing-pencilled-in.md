# Entries, not Papers, and nothing pencilled in for her

ADR 0009 called what is in a Binder its Papers. They are really entries in a couple's binder, so this renames Paper to Entry everywhere (the `papers` table is now `entries`), and the Enquiring Folder to Enquiries. The calendar's own "entries" are now its items, so the word means one thing.

## Nothing is pencilled in for her

The CRM used to show "Check-in due" on the calendar and the Studio a month before a booked wedding, until a Pre-wedding check-in was booked. Verity adds the check-in when she wants to, so the reminder is gone. A check-in is on the calendar only once she adds it as a Meeting.

A Proposal no longer keeps the day it was sent. Nothing depended on it: Folders don't move by themselves (ADR 0009), and the Florist sends the Canva copy herself. Insights snapshots drop the Proposal's sent day from version 4.

## Leafing through a binder

An open Entry shows the binder's other Entries down the side, as small sheets, with Back to the binder at the top. Pages opened from a binder that are not Entries (a Meeting, a new Invoice, their details) have Back to the binder at the top too. A Meeting on the calendar opens the Meeting, not the binder.

A binder lists its Entries most recently made or changed first, so what she was last working on is at the front; the same order holds within a kind and, later, behind a divider. In the binder, New entry is a blank placeholder box at the end of the Entries, and the Entries can be shown one kind at a time (Notes, Invoices, Links…), offering only the kinds the binder holds. A binder with many of one kind, such as a contract's invoices, will get Dividers: once a binder holds several Entries of one kind, they sit behind a divider for that kind, such as Invoices (12), with nothing for the Florist to move by hand. Dividers are automatic and by kind only, never folders she makes; they are built when Contracts come back.

A Couple is drawn as a ring binder, its spine in the colour of the Folder it is filed in, so it no longer looks like a Folder inside a Folder.

## Consequences

Migration 0014 renames the table (SQLite rewrites the foreign keys that name it, so nothing cascades), moves Couples from `enquiring` to `enquiries`, and drops `proposals.sent_on`.
