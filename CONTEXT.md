# Isabloom CRM

The back office for Isabloom, a one-person floristry business that does weddings, recurring contracts and events. It tracks clients, the jobs done for them, and the money each job earns.

## People

**Client**:
A person, couple or business that Isabloom does work for.
_Avoid_: Customer, account, contact

**Florist**:
The owner of Isabloom and the only user of the CRM.
_Avoid_: Admin, staff, user

## Work

**Job**:
A single piece of paid work delivered to a Client. Every Wedding, Contract, Event and One-off order is a Job, and revenue is always counted per Job.
_Avoid_: Booking, order, project, deal

**Venue**:
A place the Florist delivers to or works at, such as a hotel, church or barn. A Job has at most one. Each Venue is typed once and then offered as the Florist types it again; "The Grove Hotel" and "grove hotel" are the same Venue.
_Avoid_: Location, address, site (when meaning the record)

**Budget**:
What the Client said they want to spend on a Job, noted at the start. It is not the Job value, which is what was agreed, nor the Proposal total.
_Avoid_: Price, quote

**Wedding**:
A Job for a couple's wedding day, usually preceded by a Consultation and a Proposal and billed as a Deposit then a Final balance.

**Contract**:
A Job where Isabloom supplies flowers to a Client on a repeating Schedule, such as every two weeks on a Thursday.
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
The ordered list of Stages a type of Job moves through. Each Job type has its own Pipeline or none. A Job can move back a Stage, such as from Proposal to Consultation when a Proposal needs refining.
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
A Client or Job put away for good, such as a duplicate, a test or a mistake. It and everything that belongs to it (Proposal, Invoices, Day plan, Consultations) are left out of every list, total and the calendar; an archived Client takes all their Jobs with them. Only allowed while none of its Invoices still counts, so totals stay true. Restored from Settings. Unlike Lost, it says nothing about the work.
_Avoid_: Deleted, hidden

**Booked**:
A Job whose date is committed: a Wedding from Deposit taken & booked on, an Event from Booked on, an Active Contract, and every One-off order. A Wedding or Event that is not yet Booked still shows in the calendar, marked as not booked.
_Avoid_: Confirmed, secured

**Final details**:
The Wedding Stage in the weeks before the day when final numbers are agreed and the Final balance is invoiced. It starts with the Pre-wedding check-in.

**Day plan**:
The practical plan for a Wedding or Event day: delivery, set-up (from and until) and breakdown times of day, the on-site contact, access, hire items going out, and any freelancers helping.
_Avoid_: Run sheet, schedule (which belongs to Contracts)

**Pre-wedding check-in**:
A calendar entry one month before a Booked Wedding to confirm its final details. A Booked Wedding has two calendar entries: the check-in and the day itself.
_Avoid_: Final meeting

**Consultation**:
A conversation with a Client, usually before a Proposal, held in person, by video call, or over email. Only in-person and video Consultations have a slot in the calendar.
_Avoid_: Meeting, call, appointment

**Proposal**:
A designed document sent to a Client describing the flowers and price for a Job. A Job has one Proposal, revised in place until it is accepted. It opens with a headline (names, date, venue), then custom Sections, then Fees, the total and the suggested Deposit. Accepting it sets the Job's value to its total so far, as a rough guide. The Canva design may be edited afterwards, so the two can differ.
_Avoid_: Quote, estimate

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
A request for payment for one Job, sent through Stripe and marked paid by the Florist. A Job can have several Invoices as it changes over time. The CRM's money figures are a rough guide; Stripe holds the exact record.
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
The sum of paid Invoices for a Job. Invoiced and outstanding amounts are reported beside it.
_Avoid_: Income, sales

**Buy list**:
The flowers the Florist needs to order from suppliers the day before a Visit or Event.
_Avoid_: Shopping list, purchase order

## Insights

A separate context. It reads the book above but nothing above reads or depends on it. Its terms don't leak into Jobs or Money.

**Snapshot**:
The facts about one booked Wedding on one day, stored as versioned JSON: Budget against Proposal total and Job value, the Proposal's Sections, money paid, and how long each step took. Taken weekly from when the Deposit is taken until a week after the day.
_Avoid_: Report, metric

**Insight**:
A finding drawn from Snapshots that the Florist reads, such as "couples spend 20% over their budget on average". Not built yet: only Snapshots are gathered.
