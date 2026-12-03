# Weddings only for now: Enquiries stand apart, and Invoices carry the money

The book is cut back to Weddings. Contracts, Events, One-off orders, Quotes and the Job record are removed, in one clean migration that drops their tables rather than converting the sample data they held. Modelling every kind of work at once as a Job, with Weddings, Events and One-offs hanging off it, made the domain hard to follow: a Wedding is always exactly one piece of work, and a Consultation could exist without the work it was for. We considered keeping Job as the parent record and only hiding the other kinds, and turned it down because the parent was the confusing part.

An Enquiry is its own loose record, with no Client, that the Florist converts into a Client and a Wedding when she chooses (superseded by ADR 0008: an Enquiry is now a Wedding at its first Stage). Meetings (Initial consultation, Follow-up, Pre-wedding check-in) always belong to a Wedding. The Proposal is one living document per Wedding, and the Wedding's Value is its total as it stands, never locked by an acceptance. Stages are set by the Florist; after key actions the CRM only suggests the next one and logs her answer, because the business should be recorded before its rules are automated.

Money needs no shared Job shape. Every Invoice names the Wedding it is for and carries its label, so Revenue is a sum over Invoices, and each kind of work reports its own Expected income lines under the same label. Invoices go through a payments port with a stand-in Stripe adapter until the real one is written.

## Consequences

Bringing Contracts, Events or One-off orders back means a new context of their own that raises labelled Invoices and Expected income lines; the money figures and dashboard don't change. ADR 0005 is replaced. The Pipeline table in `KINDS` and Quotes go with it.
