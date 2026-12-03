# Isabloom CRM

The back office for Isabloom, a one-person floristry business that does weddings, recurring contracts and events. It tracks clients, the jobs and contracts done for them, and the money each earns.

## People

**Client**:
A person, couple or business that Isabloom does work for.
_Avoid_: Customer, account, contact

**Florist**:
The owner of Isabloom and the only user of the CRM.
_Avoid_: Admin, staff, user

## Work

**Job**:
One dated piece of paid work for a Client: a Wedding, an Event or a One-off order. A Job can belong to a Contract, as an extra on top of its Visits. Revenue is counted per Job and per Contract.
_Avoid_: Booking, order, project, deal

**Work**:
A Job or a Contract, when a rule applies to both: each has its own Pipeline, Quotes, Invoices and Consultations.
_Avoid_: Engagement

**Venue**:
A place the Florist delivers to or works at, such as a hotel, church or barn. A Job or Contract has at most one. Each Venue is typed once and then offered as the Florist types it again; "The Grove Hotel" and "grove hotel" are the same Venue.
_Avoid_: Location, address, site (when meaning the record)

**Budget**:
What the Client said they want to spend on a Job, noted at the enquiry. It is not the Job's Value, which is what was agreed, nor the Proposal total.
_Avoid_: Price, quote

**Value**:
What a Job is agreed to be worth. A Wedding's comes from its accepted Proposal and an Event's from its accepted Quote; neither is typed. A One-off order's can be typed, or set by a Quote.
_Avoid_: Price, total (when meaning the agreed amount)

**Wedding**:
A Job for a couple's wedding day, usually preceded by a Consultation and a Proposal and billed as a Deposit then a Final balance.

**Contract**:
An agreement with a Client for recurring Visits on a Schedule, such as every two weeks on a Thursday, at a price per Visit. The price is typed or set by an accepted Quote. Extras quoted on top, such as a Christmas display, are Jobs of their own (Events or One-off orders) that belong to the Contract and are invoiced on their own. A Contract is not a Job.
_Avoid_: Subscription, retainer

**Schedule**:
The rule that sets a Contract's Visit dates: a start date, an interval and an optional end date.

**Visit**:
One dated occurrence of a Contract's Schedule. A Visit can be skipped, or moved to another date (for example while the Florist is on holiday), without changing the Schedule. A moved Visit is still invoiced, in the month it moves to.
_Avoid_: Occurrence, delivery, drop

**Pause**:
A stretch of time a Contract is on hold, from a start date to an optional end. No Visits fall in a Pause, so none are shown or invoiced.
_Avoid_: Paused (as a Stage), suspension

**Event**:
A one-off Job for a business or occasion that is not a wedding, such as a workshop at a pub. Sold like a small Wedding, through a light Pipeline.
_Avoid_: Function, party

**One-off order**:
A single small Job, such as a bouquet or sympathy wreath, with no Pipeline.
_Avoid_: Order (on its own), sale

**Pipeline**:
The ordered list of Stages a kind of Work moves through. Each kind has its own Pipeline or none. A Job can move back a Stage, such as from Proposal to Consultation when a Proposal needs refining.
Wedding: Enquiry, Consultation, Proposal, Deposit taken & booked, Final details, Done.
Contract: Enquiry, Quoted, Active, Ended.
Event: Enquiry, Quoted, Booked, Done.
One-off orders have none.
_Avoid_: Funnel, workflow

**Stage**:
One step in a Pipeline, such as Enquiry or Deposit taken & booked.
_Avoid_: Status (for Jobs)

**Lost**:
The outcome of a Job that will not go ahead, reachable from any Stage before the last. A Lost Job keeps the Stage it was lost at and a Lost reason, and can be reopened. Lost is not a Stage.
_Avoid_: Cancelled, dead, closed

**Archived**:
A Client, Contract or Job put away, such as finished work, a duplicate or a test. It and everything that belongs to it (Proposal, Quotes, Details, Consultations) leave every list and the calendar; an archived Client takes their Contracts and Jobs with them, and an archived Contract takes its Jobs. Paid Invoices stay in the money totals. Only allowed once nothing is outstanding: no draft Invoices, and no sent ones still unpaid. Restored from the Archive page. Unlike Lost, it says nothing about the work.
_Avoid_: Deleted, hidden

**Booked**:
A Job whose date is committed: a Wedding from Deposit taken & booked on, an Event from Booked on, an Active Contract, and every One-off order. A Wedding or Event that is not yet Booked still shows in the calendar, marked as not booked.
_Avoid_: Confirmed, secured

**Final details**:
The Wedding Stage in the weeks before the day when final numbers are agreed and the Final balance is invoiced. It starts with the Pre-wedding check-in.

**Details**:
Everything known about a Job, filled in as it comes, in the order it usually arrives: the Enquiry (date, Venue, Budget, notes), then its Consultations, then the day. The day part, for Weddings and Events, is the delivery and arrival time, the on-site contact, access, hire items going out, and any freelancers helping. Collection is always the next day, so it has no time of its own.
_Avoid_: Day plan, run sheet, schedule (which belongs to Contracts)

**Pre-wedding check-in**:
A calendar entry one month before a Booked Wedding to confirm its final details. A Booked Wedding has two calendar entries: the check-in and the day itself.
_Avoid_: Final meeting

**Consultation**:
A dated conversation with a Client about a Job or Contract, held in person or by video call, usually before a Proposal or Quote. It is on the calendar. Talk over email is not a Consultation.
_Avoid_: Meeting, call, appointment

**Time off**:
Days the Florist blocks out, such as a holiday. Shown on the calendar for planning; work can still be booked on them, as a freelancer may cover it.
_Avoid_: Holiday (as the record), unavailable

**Proposal**:
A designed document sent to a couple describing the flowers and price for their Wedding. Only Weddings have one, revised in place until it is accepted. It opens with a headline (names, date, venue), then custom Sections, then Fees, the total and the suggested Deposit. Accepting it sets the Wedding's Value to its total. The Canva design may be edited afterwards, so the two can differ.
_Avoid_: Quote, estimate

**Quote**:
A priced list of lines offered for an Event, One-off order or Contract. Work can have several over time. Accepting one sets the price (a Job's Value, a Contract's price per Visit) to its total, and the Quote accepted before it becomes Replaced. The accepted Quote can't be removed.
_Avoid_: Estimate, proposal

**Section**:
A titled part of a Proposal with a description and up to several priced Options, such as a Bridal bouquet offered as Large or Extra large. A Section with no Options only describes, such as the palette.
_Avoid_: Line item, block

**Option**:
One priced choice within a Section. When a Section has several, the one the Client chooses counts toward the total.
_Avoid_: Variant, tier

**Fee**:
A service charge on a Proposal outside the Sections, such as travel or set-up and breakdown.
_Avoid_: Extra, surcharge

## Money

**Invoice**:
A request for payment for one Job, or for a Contract's Visits, sent through Stripe and marked paid by the Florist. Each can have several Invoices as it changes over time. A Job that belongs to a Contract is invoiced on its own. The CRM's money figures are a rough guide; Stripe holds the exact record.
_Avoid_: Bill

**Unpaid**:
An Invoice that has been sent and not yet marked paid. It is Overdue once its due date has passed.
_Avoid_: Outstanding (used for the amount, not the Invoice), pending

**Deposit**:
An Invoice for part of a Wedding's value, taken to book the date. A Proposal suggests 10% of its total, which the Florist can change, and the Florist types the amount invoiced.

**Final balance**:
The Invoice for a Wedding's value less every Deposit already invoiced.
_Avoid_: Balance due, remainder

**Revenue**:
The sum of paid Invoices for a Job or Contract. Invoiced and outstanding amounts are reported beside it.
_Avoid_: Income, sales

**Buy list**:
The flowers the Florist needs to order from suppliers the day before a Visit or Event.
_Avoid_: Shopping list, purchase order

## Insights

A separate context. It reads the book above but nothing above reads or depends on it. Its terms don't leak into Jobs or Money.

**Snapshot**:
The facts about one booked Wedding on one day, stored as versioned JSON: Budget against Proposal total and Value, the Proposal's Sections, money paid, and how long each step took. Taken weekly from when the Deposit is taken until a week after the day.
_Avoid_: Report, metric

**Insight**:
A finding drawn from Snapshots that the Florist reads, such as "couples spend 20% over their budget on average". Not built yet: only Snapshots are gathered.
