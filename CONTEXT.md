# Isabloom CRM

The back office for Isabloom, a one-person floristry business. For now it covers weddings only. The CRM is laid out like a filing cabinet: the Studio holds Folders, each Couple is a binder filed in one of them, and a binder holds Entries. Contracts, Events and One-off orders will come back later as their own contexts, with Businesses and Individuals beside Couples (ADR 0007, ADR 0009).

The CRM records first and automates later. It shows the Florist the facts and the gaps, but nothing moves on its own: she files each Couple where she sees fit.

## People

**Florist**:
The owner of Isabloom and the only user of the CRM.
_Avoid_: Admin, staff, user

**Couple**:
The two people getting married and their wedding, held as one record and one binder: both names, one main email and phone, who is paying if it isn't them, the date (exact or rough), the Venue, their Budget and Source. A Couple has one wedding. There is no separate client or wedding record (ADR 0009).
_Avoid_: Client, customer, account, contact, lead, Wedding (as the record)

## The Studio

**Studio**:
The CRM's home: the filing cabinet of Folders, what needs the Florist today, and the money.
_Avoid_: Dashboard, home screen

**Folder**:
A drawer of the filing cabinet that Couples are filed in: Enquiries, Prospect, Booked, Done or Lost. Each says how many Couples it holds, what they are worth and what they have paid. The Florist moves a Couple to any Folder at any time, in any order; nothing moves a Couple for her. Folders are not a pipeline (ADR 0009).
_Avoid_: Stage, column, lane, status, pipeline step

**Enquiries**:
The Folder for Couples who have got in touch, with little on file yet. A new enquiry is filed here. The date of a Couple in Enquiries isn't pencilled into the calendar.

**Prospect**:
The Folder for Couples who are keen: talking it through, with a Proposal on the way or out. Their date is pencilled into the calendar.
_Avoid_: Consultation, Proposal (as a folder)

**Booked**:
The Folder for Couples whose date is booked. Check-in and Final balance reminders show for them.

**Done**:
The Folder for Couples whose wedding has happened.

**Lost**:
The Folder for Couples who didn't go ahead, with an optional Lost reason and note that are kept while they stay there. They can be moved out again like any Couple.
_Avoid_: Cancelled, dead, closed

**Lost reason**:
Why a Couple didn't go ahead: another florist, over budget, no reply, date not available, wedding cancelled, or other. Always optional.

**Binder**:
A Couple seen as what the Florist opens: a contents page, then their Entries. The contents page shows what is about them but isn't an Entry: their details, the money (Value, Budget, invoiced, paid, waiting, still to invoice) and their Meetings.
_Avoid_: Folder (for a Couple), profile, record page

**Entry**:
Something in a Couple's binder: their Enquiry, a Note, the Proposal, an Invoice, the Day sheet or a Link. Every Entry has the same envelope (whose binder, its kind, when it was made and last changed) and opens as what it is; each kind keeps its own facts and rules. More kinds, such as files or inspiration, may come later.
_Avoid_: Document, file, attachment, item

**Enquiry**:
The Entry holding what a Couple sent when they got in touch, as received: their message, when it came and where from. Made when the Couple is added with a message.
_Avoid_: Lead, "Their enquiry" note

**Note**:
An Entry the Florist writes on: a title and rich text, as many as she likes.
_Avoid_: Comment, memo, notes (as a field)

**Link**:
An Entry holding a web address, such as the couple's Pinterest board, titled by the Florist or by the site it points to.
_Avoid_: Bookmark, URL

## Weddings

**Source**:
Where the couple first got in touch from: the website form, Instagram, email, a referral or other.
_Avoid_: Channel, origin

**Venue**:
The place a wedding is held. Each Venue is typed once and then offered as the Florist types it again; "The Grove Hotel" and "grove hotel" are the same Venue.
_Avoid_: Location, address, site

**Budget**:
What the couple said they want to spend, usually noted when they enquire. It is not the Couple's Value.
_Avoid_: Price, quote

**Day sheet**:
The Entry with what the Florist needs for the day itself, laid out as a run sheet: the ceremony time, when she arrives or delivers, any takedown or collection and when, and a venue contact. Anything else goes in Custom details or the day notes. A Couple has one, made the first time she saves it.
_Avoid_: Day details, day plan

**Custom detail**:
A label and value the Florist adds to a Couple's Day sheet herself, such as "Florist access: kitchen door, 7am". Labels that keep coming up are the candidates to become standard on the Day sheet.
_Avoid_: Extra field, tag

**Meeting**:
A dated conversation with the couple, with a Purpose, a format (a call, or at the venue; there is no studio), a time and notes. It sits beside the binder, on its contents page and the calendar, and is not an Entry. Most Couples have an Initial consultation, sometimes a Follow-up, and a Pre-wedding check-in.
_Avoid_: Appointment, call (as the record), Consultation (as the record)

**Purpose**:
Why a Meeting is held: Initial consultation, Follow-up or Pre-wedding check-in.

**Pre-wedding check-in**:
The Meeting about a month before the day to confirm the final details. The Florist adds it when she wants; the CRM never suggests or pencils one in.
_Avoid_: Final meeting

**Time off**:
Days the Florist blocks out, such as a holiday. Shown on the calendar for planning; a wedding can still be booked on them, as a freelancer may cover it.
_Avoid_: Holiday (as the record), unavailable

**Archived**:
A Couple put away, such as a duplicate or a test, with their binder. They leave every Folder and the calendar; paid Invoices stay in the money figures. Only allowed once no Invoice is a draft or unpaid. Unlike Lost, it says nothing about the Couple.
_Avoid_: Deleted, hidden

## Proposals

**Proposal**:
The one Entry per Couple that describes the flowers and the price. It is living: revised through the Meetings, roughly settled when the Deposit is paid, and still open to change (a new venue, more buttonholes) until the Final balance is paid. It is never locked or versioned. Each is made one of two ways: here in the editor, when what she sends is its Proposal pages, or by hand in Canva, when the CRM keeps only the design's link and its price (ADR 0012).
_Avoid_: Quote, estimate

**Made in Canva**:
A Proposal she designs by hand in Canva instead of in the editor. The CRM keeps its link and the price she types, which is the Couple's Value; it has no Sections, pages or PDF of its own.
_Avoid_: Canva copy, import, external proposal

**Proposal PDF**:
The Proposal pages printed to one PDF by Generate and kept with the Proposal for her to download and send. A Proposal keeps one; generating again replaces it.
_Avoid_: Export, attachment

**Proposal pages**:
The Proposal as the Florist sends it, laid out by the CRM in the design of her Canva template: a cover, the vision page (Style, Palette, Flowers), the Sections grouped by Part, and the summary, on A4 landscape sheets. Pages are added and dropped to fit what the Proposal holds. Printed or saved as a PDF.
_Avoid_: Template (for the pages), export, document

**Part**:
A heading that groups Sections on the Proposal pages, such as The Bridal Party & Groomsmen, The Ceremony or The Reception. Each Part starts a new page. A Section may have none.
_Avoid_: Category, group, chapter

**Style** and **Flowers**:
A few words on a Proposal about the look ("rich, dramatic and effortlessly romantic") and the flowers it uses. Shown with the Palette on the vision page.
_Avoid_: Theme, vibe

**Palette**:
The colours of a Proposal, picked as swatches, with a few words about them. Every Proposal has one; it is not a Section.
_Avoid_: Colour scheme, mood

**Section**:
A titled part of a Proposal with a description and up to several Options, such as a Bridal bouquet at £150 for a large one or £200 for an extra large one. A Section with no Options only describes, such as a note on the venue.
_Avoid_: Line item, block

**Option**:
A price within a Section, with a description when it needs one, such as £100 for a small bouquet. A Section with one Option usually needs no description. When a Section has several, the one the couple chooses counts toward the total.
_Avoid_: Variant, tier

**Fee**:
A charge on a Proposal outside the Sections, such as travel or set-up and breakdown.
_Avoid_: Extra, surcharge

**Value**:
What a Couple's wedding is worth: its Proposal total as it stands today, or the price typed for a Proposal made in Canva. It moves whenever the Proposal does.
_Avoid_: Price, total (when meaning the agreed amount)


## Gallery

**Gallery**:
The Florist's own photos, kept in the CRM to illustrate Proposals: past work, flowers, ideas. Each is a Photo.
_Avoid_: Library, media, assets, uploads

**Photo**:
A picture in the Gallery, with a name she gives it and Tags. Shrunk to 2000 pixels on the long side when added, which is plenty for a printed page.
_Avoid_: Image, asset, file

**Album**:
A named set of Photos in the Gallery that she makes, such as Flowers, Ceremonies, Bridal bouquets or Buttonholes. A Photo is in one Album or none; Photos in none sit outside the Albums. Taking an Album away keeps its Photos.
_Avoid_: Folder (that is a drawer of Couples), collection, category

**Tag**:
A word or two on a Photo saying what it shows, such as bouquet, buttonhole or peony, to find it again. Lower-case, any number per Photo.
_Avoid_: Label, category

## Money

**Invoice**:
An Entry asking for payment: a Wedding invoice, or through Stripe a Deposit, the Final balance, or an Extra. Each one names the Couple it is for and carries their names as its label ("Sophie & James Hart"), so the money figures never need to know what kind of work it was. A Stripe one is created and sent through Stripe and marked paid when Stripe says so; until Stripe is connected, a stand-in answers instead and the Florist simulates the payment.
_Avoid_: Bill

**Wedding invoice**:
The Florist's own Invoice for a Couple's wedding, on her own layout rather than Stripe's: one document with the total, the Deposit inside it, and the balance, each with its due date. She sends it herself, prints it or saves it as a PDF, and marks the Deposit and the balance paid separately as each comes in. It counts as both the Deposit and the Final balance, so only Extras follow it. Offered first while nothing has booked the date.
_Avoid_: Manual invoice, PDF invoice

**Unpaid**:
An Invoice that has been sent and not yet paid. It is Overdue once its due date has passed. A Wedding invoice with only its Deposit paid shows as Deposit paid, still counted as unpaid, and is Overdue if either due date passes unpaid.
_Avoid_: Outstanding (used for the amount), pending

**Deposit**:
The Invoice that books the date, or the part of a Wedding invoice that does. The Florist types a Stripe Deposit's amount; a Wedding invoice suggests the Proposal's deposit share.

**Final balance**:
The Invoice for the Value less everything already invoiced, worked out when the Florist creates it and editable before it is sent. It is contracted to be paid a month before the day; "Final balance due" shows from about six weeks out.
_Avoid_: Balance due, remainder

**Extra**:
An Invoice for a change made after the Final balance, such as buttonholes added in the last week.

**Unbilled**:
The difference between a Couple's Value and everything invoiced for it, once the Final balance exists. Shown as "£X unbilled" when the Proposal grew, or "£X over" when it shrank, so the Florist can raise an Extra or note a refund.

**Revenue**:
The sum of paid Invoices, grouped by what they are for. Invoiced and outstanding amounts are reported beside it.
_Avoid_: Income, sales

**Expected income**:
Money not yet invoiced that a Couple should bring in: their Value less what has been invoiced, labelled with their names. Added up on the Studio, and shown as "Still to invoice" in the binder. Couples in Lost expect nothing.
_Avoid_: Forecast, projected revenue

## Insights

A separate context. It reads the book above but nothing above reads or depends on it. Its terms don't leak into Couples or Money.

**Snapshot**:
The facts about one booked Couple on one day, stored as versioned JSON: Budget against Value, the Proposal's Sections, money paid, and how long each step took. Taken weekly from when the Deposit is paid until a week after the day.
_Avoid_: Report, metric

**Insight**:
A finding drawn from Snapshots that the Florist reads, such as "couples spend 20% over their budget on average". Not built yet: only Snapshots are gathered.
