# The Florist works in Folders of Documents, not in a dashboard

Verity tried the dashboard version and found it dry and unfamiliar. She runs the business the way she ran it in Google Drive: each Client has a folder of documents (notes, a proposal, invoices), and she moves that folder between folders named for where the work is (Enquiries, Consultations, Booked). The CRM now looks and behaves like that. The home page, the Studio, shows the Folders of each line of work and the money; opening a Folder shows the Clients filed in it; opening a Client shows their Documents. There is no side menu.

The domain underneath stays as it is. A Folder is a view of the Stage (or, for Enquiries, of an open Enquiry): moving a Client to another Folder sets the Stage, or Converts the Enquiry, exactly as the Stage control does. Each kind of Document is one of the records that already exist (a Meeting, the Proposal, an Invoice, the Day details, the Wedding's notes), so nothing is migrated. The core lists a Folder's Clients and a Client's Documents; pages only draw them (ADR 0003).

We considered a single generic Document table with a type column, and turned it down: each kind of Document has its own rules (a Proposal prices, an Invoice is paid), and those rules are why the CRM is worth having. Documents are kinds, not rows of one shape.

## Consequences

Every line of work has its own pipeline of Folders and its own kinds of Document. When Contracts come back (ADR 0007), they bring Folders such as Leads, Trial, Quote out, Active and Ended, and Documents such as an Agreement and a Delivery log, without changing the Weddings ones.

Notes are still one field on a Wedding. Making them separate Documents, and letting the Florist attach her own photos and PDFs, needs new tables and comes next.
