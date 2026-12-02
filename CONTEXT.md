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

**Wedding**:
A Job for a couple's wedding day, usually preceded by a Consultation and a Proposal and billed as a Deposit then a Final balance.

**Contract**:
A Job where Isabloom supplies flowers to a Client on a repeating Schedule, such as every two weeks on a Thursday.
_Avoid_: Subscription, retainer

**Schedule**:
The rule that sets a Contract's Visit dates: a start date, an interval and an optional end date.

**Visit**:
One dated occurrence of a Contract's Schedule. A Visit can be skipped without changing the Schedule.
_Avoid_: Occurrence, delivery, drop

**Event**:
A one-off Job for a business or occasion that is not a wedding, such as a workshop at a pub.
_Avoid_: Function, party

**One-off order**:
A single small Job, such as a bouquet or sympathy wreath, with no Pipeline.
_Avoid_: Order (on its own), sale

**Pipeline**:
The ordered list of Stages a type of Job moves through. Each Job type has its own Pipeline or none.
_Avoid_: Funnel, workflow

**Stage**:
One step in a Pipeline, such as Enquiry or Deposit taken & booked.
_Avoid_: Status (for Jobs)

**Consultation**:
A meeting with a Client, usually before a Proposal, that is held in the calendar.
_Avoid_: Meeting, call, appointment

**Proposal**:
A designed document sent to a Client describing the flowers and price for a Job, built from a fixed structure.
_Avoid_: Quote, estimate

## Money

**Invoice**:
A request for payment for one Job, sent and paid through Stripe.
_Avoid_: Bill

**Deposit**:
An Invoice for part of a Wedding's value, taken to book the date. The Florist types the amount.

**Final balance**:
The Invoice for a Wedding's value less every Deposit already invoiced.
_Avoid_: Balance due, remainder

**Revenue**:
The sum of paid Invoices for a Job. Invoiced and outstanding amounts are reported beside it.
_Avoid_: Income, sales

**Buy list**:
The flowers the Florist needs to order from suppliers the day before a Visit or Event.
_Avoid_: Shopping list, purchase order
