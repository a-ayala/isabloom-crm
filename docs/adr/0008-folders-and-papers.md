# The Florist works in Folders of Papers, not in a dashboard

Verity tried the dashboard version and found it dry and unfamiliar. She runs the business the way she ran it in Google Drive: each Client has a folder of documents (notes, a proposal, invoices), and she moves that folder between folders named for where the work is (Enquiries, Consultations, Booked). The CRM now looks and behaves like that. The home page, the Studio, shows the Folders and the money; opening a Folder shows the Clients filed in it; opening a Client's folder shows the Papers in it. There is no side menu.

## The model

**A Folder is a Stage.** Stage gains Enquiry at the front: Enquiry, Consultation, Proposal, Booked, Done, and the Folders are exactly those. Moving a Client's folder to another Folder sets the Stage, the same as the Stage control. The Folders are fixed in code, not something the Florist edits: they are where the CRM's rules hang (the "Move to …?" prompts, what is pencilled into the calendar, when a check-in is due).

**An Enquiry is a Wedding at its first Stage.** Before, an Enquiry was its own record that the Florist Converted into a Client and a Wedding. In Drive there is no conversion: a folder is made when someone gets in touch and moved along. So a new enquiry now makes a Client and a Wedding at once, filed in Enquiries, and their message becomes its first Note. Closing an Enquiry is marking the Wedding Lost. The Enquiry record, Convert and Closed are gone.

**Work hangs off the Client.** For now the only kind of work is a Wedding, kept as its own record beside the Client. When Contracts, Events and One-off orders come back (ADR 0007), each is another kind of work for a Client, with its own Folders and its own kinds of Paper, without changing the Weddings ones.

**A Paper is something the CRM makes and keeps.** We call them Papers, not documents, so nobody reads "document" as an uploaded file: the CRM owns every Paper, and there are no attachments. The kinds are Note, Meeting, Proposal, Invoice and Day sheet. Each Paper has one envelope in `papers` (whose folder, its kind, the Florist's title for a Note, when it was made and last changed), and each kind keeps its facts in its own table under the same id: `notes`, `meetings`, `proposals`, `invoices`, `day_sheets`. The kind tables keep their `wedding_id` too, so each can still be read on its own. The core lists a folder's Papers in the order they were made, so the folder reads as the story of the wedding (ADR 0003).

A Wedding can hold as many Notes as she likes. Its old notes field and its day details became a Note and a Day sheet.

## Considered

A single generic document table with a type and a JSON body: turned down. Each kind has its own rules (a Proposal prices, an Invoice is paid, a Meeting is on the calendar), and those rules are why the CRM is worth having. The envelope is shared; the facts are not.

Keeping Enquiries apart from Weddings (ADR 0007) and converting them: turned down for the reason above. Verity never converts anything; she moves folders.

Letting the Florist make her own Folders: turned down for now. Free-form folders can't carry rules; fixed Folders per kind of work can.

## Consequences

Migration 0012 carries everything across: open and closed Enquiries become Clients and Weddings (closed ones Lost, with their reason), keeping their ids, so old links redirect; a converted Enquiry's Wedding takes its Source and the day they got in touch; each Enquiry's message and each Wedding's notes become Notes; meetings, proposals and invoices get their envelope; day details become a Day sheet. The weddings table is changed in place, because dropping it would cascade, so its stage column keeps an unused default.

A Wedding's Papers are deleted with it (by cascade), though the CRM only archives Weddings. Only Notes and Meetings can be deleted by the Florist; Invoices are voided, never deleted.
