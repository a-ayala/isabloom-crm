# Contracts are agreements, Quotes are their own records, and kinds of work are defined once

Replaced by [ADR 0007](0007-weddings-only-enquiries-apart-invoices-carry-the-money.md): Contracts, Quotes and kinds of work are removed for now.

Contracts used to be a type of Job, with a Schedule bolted onto the jobs table, and every kind of Job could take a Proposal. In practice a Contract is an agreement with recurring Visits that can also carry one-off extras (a Christmas display), only Weddings get a designed Proposal, and Events, One-off orders and Contracts are priced with simple Quotes that are revised over time.

So a Contract is now its own record (`contracts`), and a Job is one dated piece of work (Wedding, Event or One-off order) that may belong to a Contract through `contractId`. Quotes are their own records, several per Job or Contract; accepting one sets the price and marks the one accepted before it Replaced. Proposals are for Weddings only. A Job's Value is never typed for Weddings and Events: it comes from the accepted Proposal or Quote. What differs between kinds of work (Pipeline, how it is priced, whether its price can be typed, whether it has a day to plan, which Invoices it takes, the Buy-list lead time) lives in one table, `KINDS` in `src/core/kinds.ts`, and the rules read it instead of asking "is this a wedding?".

## Consequences

Migration 0007 moves contract rows out of `jobs` (keeping their ids), points pauses, skips, moves, invoices and consultations at the Contract, and turns earlier non-wedding Proposals into one-line Quotes. An Invoice belongs to exactly one of a Job or a Contract. Pages for a Job and a Contract share the same components and post handler (`src/lib/work-actions.ts`), keyed by an `Owner`. Archiving now waits only for outstanding Invoices: paid ones stay in the totals after archiving.
