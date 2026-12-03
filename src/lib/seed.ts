import { addDays, venueKey, type IsoDate, type PaperKind, type ProposalSection } from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

/** Deletes every record. */
export async function clearAll() {
  const d = db();
  await d.batch([
    d.delete(t.insightSnapshots),
    d.delete(t.invoices),
    d.delete(t.proposals),
    d.delete(t.meetings),
    d.delete(t.enquiries),
    d.delete(t.notes),
    d.delete(t.links),
    d.delete(t.daySheets),
    d.delete(t.papers),
    d.delete(t.couples),
    d.delete(t.timeOff),
    d.delete(t.venues),
  ]);
}

const option = (label: string, pounds: number, description = "") => ({ label, description, pricePence: pounds * 100 });
const section = (title: string, description: string, options: ReturnType<typeof option>[] = [], chosen: number | null = null): ProposalSection => ({ title, description, options, chosen });

/** Replaces everything with believable sample data, dated around today. */
export async function loadSampleData(today: IsoDate) {
  await clearAll();
  const d = db();
  const on = (days: number) => addDays(today, days);
  const id = () => crypto.randomUUID();

  const venueNames = ["The Old Rectory, Bath", "Hampton Barn", "St Mary's, Frome", "Longmead Farm", "Riverside Hall", "Orchard House"];
  const venues = venueNames.map((name) => ({ id: id(), name, key: venueKey(name) }));
  const venue = (name: string) => venues.find((v) => v.name === name)!.id;

  const w = { hart: id(), nair: id(), ward: id(), doyle: id(), brooks: id(), patel: id(), carter: id(), thompson: id() };
  // When each couple first got in touch.
  const asked = (days: number) => `${on(days)}T09:30:00.000Z`;
  const daysFrom = (date: IsoDate) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  const couples: (typeof t.couples.$inferInsert)[] = [
    { id: w.hart, names: "Sophie & James Hart", email: "sophie.hart@example.com", phone: "07700 900111", payer: "Sophie's parents", venueId: venue("The Old Rectory, Bath"), folder: "booked", date: on(32), budgetPence: 450000, source: "website", createdAt: asked(-200) },
    { id: w.nair, names: "Priya Nair & Tom Ellis", email: "priya.nair@example.com", phone: "07700 900222", venueId: venue("Hampton Barn"), folder: "prospect", date: on(262), budgetPence: 500000, source: "referral", createdAt: asked(-40) },
    { id: w.ward, names: "Lucy & Sam Ward", email: "lucy.ward@example.com", phone: "07700 900333", venueId: venue("St Mary's, Frome"), folder: "prospect", date: on(150), budgetPence: 300000, source: "instagram", createdAt: asked(-12) },
    { id: w.doyle, names: "Hannah & Mark Doyle", email: "hannah.doyle@example.com", phone: "07700 900444", venueId: venue("Longmead Farm"), folder: "done", date: on(-46), createdAt: asked(-320) },
    { id: w.brooks, names: "Ella & Jack Brooks", email: "ella.brooks@example.com", phone: "07700 900555", venueId: venue("Riverside Hall"), folder: "lost", date: on(129), lostReason: "over_budget", createdAt: asked(-90) },
    { id: w.patel, names: "Anita Patel", email: "anita.p@example.com", roughDate: "Summer next year", folder: "enquiring", source: "website", createdAt: asked(-3) },
    { id: w.carter, names: "Ben & Rosie Carter", phone: "07700 900777", date: on(300), venueId: venue("Orchard House"), folder: "enquiring", source: "referral", createdAt: asked(-1) },
    { id: w.thompson, names: "Mia Thompson", email: "mia.t@example.com", folder: "lost", source: "email", lostReason: "no_reply", createdAt: asked(-30) },
  ];

  // Every Paper's envelope, made as each record is (ADR 0009).
  const papers: (typeof t.papers.$inferInsert)[] = [];
  const paper = (coupleId: string, kind: PaperKind, made: number, title: string | null = null) => {
    const paperId = id();
    papers.push({ id: paperId, coupleId, kind, title, createdAt: asked(made), updatedAt: asked(made) });
    return paperId;
  };
  const note = (coupleId: string, made: number, title: string, body: string) => ({ id: paper(coupleId, "note", made, title), coupleId, body });
  const enquiry = (coupleId: string, made: number, message: string) => ({ id: paper(coupleId, "enquiry", made), coupleId, message });
  const enquiries: (typeof t.enquiries.$inferInsert)[] = [
    enquiry(w.hart, -200, "<p>Hello! We're getting married at the Old Rectory and would love garden-style flowers.</p>"),
    enquiry(w.ward, -12, "<p>Found you on Instagram. We love peonies.</p>"),
    enquiry(w.patel, -3, "<p>Small wedding, about 40 guests. Wildflower feel.</p>"),
    enquiry(w.carter, -1, "<p>Referred by the Doyles.</p>"),
  ];
  const notes: (typeof t.notes.$inferInsert)[] = [note(w.hart, -189, "Flowers they love", "<p>Garden roses, sweet peas and lots of soft green. No lilies.</p>")];
  const links: (typeof t.links.$inferInsert)[] = [{ id: paper(w.hart, "link", -185, "Their Pinterest board"), coupleId: w.hart, url: "https://www.pinterest.com/" }];
  const daySheets: (typeof t.daySheets.$inferInsert)[] = [
    {
      id: paper(w.hart, "day", -20), coupleId: w.hart, ceremonyTime: "13:00", arrivalTime: "08:00", takedown: "Next morning, 10am", venueContact: "Mel, venue coordinator, 01225 960111",
      customDetails: [{ label: "Florist access", value: "Side gate on Church Lane; van can park by the barn" }, { label: "Hire items out", value: "Arch frame, 12 gold candlesticks" }],
    },
  ];

  const proposals: (typeof t.proposals.$inferInsert)[] = [
    {
      id: paper(w.hart, "proposal", -175), coupleId: w.hart, sentOn: on(-170), canvaUrl: "https://www.canva.com/", names: "Sophie & James", date: on(32), venue: "The Old Rectory, Bath",
      sections: [
        section("Colour palette", "White and soft green, garden style"),
        section("Ceremony", "Arch installation, two pedestals, aisle meadow", [option("Ceremony flowers", 2600)]),
        section("Reception", "12 low table centres, top table garland", [option("Reception flowers", 1500)]),
        section("Personal flowers", "Bridal bouquet, 4 bridesmaids, 10 buttonholes", [option("Personal flowers", 700)]),
      ],
      fees: [{ label: "Set-up and breakdown", pricePence: 15000 }],
    },
    {
      id: paper(w.nair, "proposal", -10), coupleId: w.nair, sentOn: on(-5), canvaUrl: "https://www.canva.com/", names: "Priya & Tom", date: on(262), venue: "Hampton Barn",
      sections: [
        section("Colour palette", "Deep plum, blush and copper"),
        section("Ceremony installation", "Hanging installation over the barn floor", [option("Hanging cloud", 1800, "Dried and fresh blooms on a suspended frame")]),
        section("Bridal bouquet", "Loose and trailing", [option("Large", 150, "Garden roses, dahlias and ribbon"), option("Extra large", 200, "As large, with trailing amaranthus")]),
        section("Reception centres", "16 tables", [option("Tall and low mix", 2880, "8 tall, 8 low")]),
      ],
      fees: [{ label: "Travel", pricePence: 4500 }, { label: "Set-up and breakdown", pricePence: 25000 }],
    },
    {
      id: paper(w.doyle, "proposal", -285), coupleId: w.doyle, sentOn: on(-280), canvaUrl: "https://www.canva.com/", names: "Hannah & Mark", date: on(-46), venue: "Longmead Farm",
      sections: [section("Colour palette", "Peach, cream and dusty sage"), section("All flowers", "Ceremony, reception and personal flowers", [option("Wedding flowers", 4030)])],
    },
  ];

  let n = 1001;
  type Inv = typeof t.invoices.$inferInsert;
  const inv = (v: Omit<Inv, "number" | "id">): Inv => ({ ...v, id: paper(v.coupleId, "invoice", daysFrom(v.issuedOn!)), number: `INV-${n++}` });
  const invoices: Inv[] = [
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "deposit", description: "Wedding deposit", amountPence: 40000, status: "paid", issuedOn: on(-260), dueOn: on(-246), paidAt: on(-258), stripeInvoiceId: "in_standin_inv1001" }),
    inv({ coupleId: w.hart, label: "Sophie & James Hart", kind: "deposit", description: "Wedding deposit", amountPence: 50000, status: "paid", issuedOn: on(-150), dueOn: on(-136), paidAt: on(-148), stripeInvoiceId: "in_standin_inv1002" }),
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "final", description: "Final balance", amountPence: 360000, status: "paid", issuedOn: on(-76), dueOn: on(-62), paidAt: on(-61), stripeInvoiceId: "in_standin_inv1003" }),
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "extra", description: "Two extra buttonholes", amountPence: 3000, status: "sent", issuedOn: on(-40), dueOn: on(-26), stripeInvoiceId: "in_standin_inv1004" }),
  ];

  type Meeting = typeof t.meetings.$inferInsert;
  const meeting = (v: Omit<Meeting, "id">): Meeting => ({ ...v, id: id() });
  const meetings: Meeting[] = [
    meeting({ coupleId: w.ward, purpose: "initial_consultation", format: "call", date: on(-6), time: "11:00", notes: "They love peonies, no lilies. Soft whites and blush." }),
    meeting({ coupleId: w.ward, purpose: "follow_up", format: "venue", date: on(6), time: "11:00", notes: "Walk round St Mary's with the verger." }),
    meeting({ coupleId: w.nair, purpose: "follow_up", format: "call", date: on(2), time: "15:30", notes: "Go through the proposal." }),
    meeting({ coupleId: w.hart, purpose: "initial_consultation", format: "call", date: on(-190), time: "10:00" }),
  ];

  const timeOff: (typeof t.timeOff.$inferInsert)[] = [{ from: on(44), to: on(50), note: "Holiday" }];

  // D1 allows at most 100 bound values per statement, so insert a few rows at a time.
  const chunks = <T,>(rows: T[], size: number) => Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, i * size + size));
  const statements = [
    ...chunks(venues, 10).map((r) => d.insert(t.venues).values(r)),
    ...chunks(couples, 3).map((r) => d.insert(t.couples).values(r)),
    ...chunks(papers, 10).map((r) => d.insert(t.papers).values(r)),
    ...chunks(enquiries, 10).map((r) => d.insert(t.enquiries).values(r)),
    ...chunks(notes, 10).map((r) => d.insert(t.notes).values(r)),
    d.insert(t.links).values(links),
    d.insert(t.daySheets).values(daySheets),
    ...chunks(proposals, 3).map((r) => d.insert(t.proposals).values(r)),
    ...chunks(invoices, 5).map((r) => d.insert(t.invoices).values(r)),
    ...chunks(meetings, 10).map((r) => d.insert(t.meetings).values(r)),
    d.insert(t.timeOff).values(timeOff),
  ];
  await d.batch(statements as [(typeof statements)[number], ...(typeof statements)[number][]]);
}
