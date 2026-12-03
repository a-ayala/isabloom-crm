# Isabloom CRM

The back office for Isabloom, a one-person floristry business. For now it covers weddings only: an enquiry comes in as a Wedding in Enquiries, is priced in a Proposal, invoiced as a Deposit and a Final balance, and done. Contracts, Events and One-off orders will come back later as their own contexts (ADR 0007).

The CRM records first and automates later. It shows the Florist the facts and the gaps, and suggests the next step after a key action, but nothing moves on its own until real use shows a pattern worth a rule.

## People

**Florist**:
The owner of Isabloom and the only user of the CRM.
_Avoid_: Admin, staff, user

**Client**:
The couple a Wedding is for, held as one record: both names, one main email and phone, and an optional note on who is paying, such as a parent. Work hangs off the Client: for now only Weddings, later Contracts, Events and One-off orders too.
_Avoid_: Customer, account, contact, lead

## The Studio

**Studio**:
The CRM's home: the Folders of each line of work, what needs the Florist today, and the money.
_Avoid_: Dashboard, home screen

**Folder**:
Where a Client's folder is filed, named for how far the work has got. Weddings has five, one for each Stage: Enquiries, Consultations, Proposals, Booked and Done. Moving a Client to another Folder sets the Stage. Lost Weddings leave the Folders. The Folders are fixed in the app, and each line of work will have its own (ADR 0008).
_Avoid_: Column, lane, status

**Paper**:
Something in a Client's folder for their Wedding that the CRM makes and keeps itself: a Note, a Meeting, the Proposal, an Invoice or the Day sheet. Every Paper has the same envelope (whose folder, its kind, when it was made and last changed); each kind keeps its own facts and rules. A Paper is never an uploaded file.
_Avoid_: Document, file, attachment, item

**Note**:
A Paper the Florist writes on: a title and rich text, as many as she likes. A new enquiry's message becomes the first, "Their enquiry".
_Avoid_: Comment, memo, notes (as a field)

## Weddings

**Enquiry**:
A Wedding at its first Stage: someone has asked, and the Florist hasn't pursued it yet. Only the couple's names are needed; it can also hold a way to contact them, a date (exact or rough, such as "summer 2028"), a Venue, a Source and a Budget, with their message as a Note. Pursuing it is moving it to Consultations; one she won't pursue is Lost. An Enquiry's date isn't pencilled into the calendar.
_Avoid_: Lead, prospect

**Source**:
Where the couple first got in touch from: the website form, Instagram, email, a referral or other.
_Avoid_: Channel, origin

**Wedding**:
A couple's wedding day that Isabloom is doing, or might do, the flowers for, from their first enquiry to done. It holds its Stage and its folder of Papers: Notes, Meetings, its Proposal, its Invoices and its Day sheet.
_Avoid_: Job, booking, event, project

**Stage**:
Where a Wedding is, and so its Folder: Enquiry, Consultation, Proposal, Booked or Done. The Florist sets it with one click. After a key action, such as a Deposit marked paid, the CRM asks whether to move it on ("Move to Booked?") and changes nothing unless she says yes; each answer is kept, so prompts she always accepts can later become rules.
_Avoid_: Status, pipeline step

**Lost**:
The outcome of a Wedding that will not go ahead, with an optional Lost reason and note. A Lost Wedding keeps the Stage it was lost at and can be reopened. Lost is not a Stage.
_Avoid_: Cancelled, dead, closed

**Lost reason**:
Why a Wedding did not go ahead, at whatever Stage: another florist, over budget, no reply, date not available, wedding cancelled, or other. Always optional.

**Venue**:
The place a Wedding is held. Each Venue is typed once and then offered as the Florist types it again; "The Grove Hotel" and "grove hotel" are the same Venue.
_Avoid_: Location, address, site

**Budget**:
What the couple said they want to spend, usually noted when they enquire. It is not the Wedding's Value.
_Avoid_: Price, quote

**Day sheet**:
The Paper with what the Florist needs for the day itself: the ceremony time, when she arrives or delivers, any takedown or collection and when, and a venue contact. Anything else goes in Custom details or the day notes. A Wedding has one, made the first time she saves it.
_Avoid_: Day details, day plan, run sheet

**Custom detail**:
A label and value the Florist adds to a Wedding's Day sheet herself, such as "Florist access: kitchen door, 7am". Labels that keep coming up across Weddings are the candidates to become standard on the Day sheet.
_Avoid_: Extra field, tag

**Meeting**:
A dated conversation with the couple about their Wedding, with a Purpose, a format (a call, or at the venue; there is no studio), a time and notes. It is on the calendar. Most Weddings have an Initial consultation, sometimes a Follow-up, and a Pre-wedding check-in.
_Avoid_: Appointment, call (as the record), Consultation (as the record)

**Purpose**:
Why a Meeting is held: Initial consultation, Follow-up or Pre-wedding check-in.

**Pre-wedding check-in**:
The Meeting about a month before the day to confirm the final details. Once a Wedding is Booked, "Check-in due" shows from about five weeks out until one is booked; the CRM never books it.
_Avoid_: Final meeting

**Time off**:
Days the Florist blocks out, such as a holiday. Shown on the calendar for planning; a Wedding can still be booked on them, as a freelancer may cover it.
_Avoid_: Holiday (as the record), unavailable

**Archived**:
A Client or Wedding put away, such as a duplicate or a test, with everything that belongs to it. It leaves every list and the calendar; paid Invoices stay in the money figures. Only allowed once no Invoice is a draft or unpaid. Unlike Lost, it says nothing about the Wedding.
_Avoid_: Deleted, hidden

## Proposals

**Proposal**:
The one document per Wedding that describes the flowers and the price. It is living: revised through the Meetings, roughly settled when the Deposit is paid, and still open to change (a new venue, more buttonholes) until the Final balance is paid. It is never locked or versioned. The Florist designs the copy she sends in Canva and keeps its link on the Proposal.
_Avoid_: Quote, estimate

**Section**:
A titled part of a Proposal with a description and up to several priced Options, such as a Bridal bouquet offered as Large or Extra large. A Section with no Options only describes, such as the palette.
_Avoid_: Line item, block

**Option**:
One priced choice within a Section, with a quantity. When a Section has several, the one the couple chooses counts toward the total.
_Avoid_: Variant, tier

**Fee**:
A charge on a Proposal outside the Sections, such as travel or set-up and breakdown.
_Avoid_: Extra, surcharge

**Value**:
What a Wedding is worth: its Proposal total as it stands today. It is never typed and moves whenever the Proposal does.
_Avoid_: Price, total (when meaning the agreed amount)

## Money

**Invoice**:
A request for payment for a Wedding: a Deposit, the Final balance, or an Extra. Each one names the Wedding it is for and carries its label ("Hart wedding"), so the money figures never need to know what kind of work it was. It is created and sent through Stripe and marked paid when Stripe says so; until Stripe is connected, a stand-in answers instead and the Florist simulates the payment.
_Avoid_: Bill

**Unpaid**:
An Invoice that has been sent and not yet paid. It is Overdue once its due date has passed.
_Avoid_: Outstanding (used for the amount), pending

**Deposit**:
The Invoice that books the date. The Florist types its amount.

**Final balance**:
The Invoice for the Value less everything already invoiced, worked out when the Florist creates it and editable before it is sent. It is contracted to be paid a month before the day; "Final balance due" shows from about six weeks out.
_Avoid_: Balance due, remainder

**Extra**:
An Invoice for a change made after the Final balance, such as buttonholes added in the last week.

**Unbilled**:
The difference between a Wedding's Value and everything invoiced for it, once the Final balance exists. Shown as "£X unbilled" when the Proposal grew, or "£X over" when it shrank, so the Florist can raise an Extra or note a refund.

**Revenue**:
The sum of paid Invoices, grouped by what they are for. Invoiced and outstanding amounts are reported beside it.
_Avoid_: Income, sales

**Expected income**:
Money not yet invoiced that a Wedding should bring in: its Value less what has been invoiced, labelled with the Wedding. Added up on the dashboard as the pipeline. Lost Weddings expect nothing.
_Avoid_: Forecast, projected revenue

## Insights

A separate context. It reads the book above but nothing above reads or depends on it. Its terms don't leak into Weddings or Money.

**Snapshot**:
The facts about one booked Wedding on one day, stored as versioned JSON: Budget against Value, the Proposal's Sections, money paid, and how long each step took. Taken weekly from when the Deposit is paid until a week after the day.
_Avoid_: Report, metric

**Insight**:
A finding drawn from Snapshots that the Florist reads, such as "couples spend 20% over their budget on average". Not built yet: only Snapshots are gathered.
