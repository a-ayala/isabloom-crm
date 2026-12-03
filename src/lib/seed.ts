import { addDays, ENQUIRY_NOTE_TITLE, venueKey, type IsoDate, type PaperKind, type ProposalSection } from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

/** Deletes every record. */
export async function clearAll() {
  const d = db();
  await d.batch([
    d.delete(t.insightSnapshots),
    d.delete(t.stagePrompts),
    d.delete(t.invoices),
    d.delete(t.proposals),
    d.delete(t.meetings),
    d.delete(t.notes),
    d.delete(t.daySheets),
    d.delete(t.papers),
    d.delete(t.weddings),
    d.delete(t.timeOff),
    d.delete(t.venues),
    d.delete(t.clients),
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

  const c = { hart: id(), nair: id(), ward: id(), doyle: id(), brooks: id(), patel: id(), carter: id(), thompson: id() };
  const clients: (typeof t.clients.$inferInsert)[] = [
    { id: c.hart, name: "Sophie & James Hart", email: "sophie.hart@example.com", phone: "07700 900111", payer: "Sophie's parents" },
    { id: c.nair, name: "Priya Nair & Tom Ellis", email: "priya.nair@example.com", phone: "07700 900222" },
    { id: c.ward, name: "Lucy & Sam Ward", email: "lucy.ward@example.com", phone: "07700 900333" },
    { id: c.doyle, name: "Hannah & Mark Doyle", email: "hannah.doyle@example.com", phone: "07700 900444" },
    { id: c.brooks, name: "Ella & Jack Brooks", email: "ella.brooks@example.com", phone: "07700 900555" },
    { id: c.patel, name: "Anita Patel", email: "anita.p@example.com" },
    { id: c.carter, name: "Ben & Rosie Carter", phone: "07700 900777" },
    { id: c.thompson, name: "Mia Thompson", email: "mia.t@example.com" },
  ];

  const w = { hart: id(), nair: id(), ward: id(), doyle: id(), brooks: id(), patel: id(), carter: id(), thompson: id() };
  // When each couple first got in touch.
  const asked = (days: number) => `${on(days)}T09:30:00.000Z`;
  const daysFrom = (date: IsoDate) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  const weddings: (typeof t.weddings.$inferInsert)[] = [
    { id: w.hart, clientId: c.hart, title: "Hart wedding", venueId: venue("The Old Rectory, Bath"), stage: "booked", date: on(32), budgetPence: 450000, source: "website", createdAt: asked(-200) },
    { id: w.nair, clientId: c.nair, title: "Nair & Ellis wedding", venueId: venue("Hampton Barn"), stage: "proposal", date: on(262), budgetPence: 500000, source: "referral", createdAt: asked(-40) },
    { id: w.ward, clientId: c.ward, title: "Ward wedding", venueId: venue("St Mary's, Frome"), stage: "consultation", date: on(150), budgetPence: 300000, source: "instagram", createdAt: asked(-12) },
    { id: w.doyle, clientId: c.doyle, title: "Doyle wedding", venueId: venue("Longmead Farm"), stage: "done", date: on(-46), createdAt: asked(-320) },
    { id: w.brooks, clientId: c.brooks, title: "Brooks wedding", venueId: venue("Riverside Hall"), stage: "proposal", date: on(129), lostOn: on(-20), lostReason: "over_budget", createdAt: asked(-90) },
    { id: w.patel, clientId: c.patel, title: "Patel wedding", roughDate: "Summer next year", stage: "enquiry", source: "website", createdAt: asked(-3) },
    { id: w.carter, clientId: c.carter, title: "Carter wedding", date: on(300), venueId: venue("Orchard House"), stage: "enquiry", source: "referral", createdAt: asked(-1) },
    { id: w.thompson, clientId: c.thompson, title: "Thompson wedding", stage: "enquiry", source: "email", lostOn: on(-10), lostReason: "no_reply", createdAt: asked(-30) },
  ];

  // Every Paper's envelope, made as each record is (ADR 0008).
  const papers: (typeof t.papers.$inferInsert)[] = [];
  const paper = (weddingId: string, kind: PaperKind, made: number, title: string | null = null) => {
    const paperId = id();
    papers.push({ id: paperId, weddingId, kind, title, createdAt: asked(made), updatedAt: asked(made) });
    return paperId;
  };
  const note = (weddingId: string, made: number, title: string, body: string) => ({ id: paper(weddingId, "note", made, title), weddingId, body });
  const notes: (typeof t.notes.$inferInsert)[] = [
    note(w.ward, -12, ENQUIRY_NOTE_TITLE, "<p>Found us on Instagram. Loves peonies.</p>"),
    note(w.patel, -3, ENQUIRY_NOTE_TITLE, "<p>Small wedding, about 40 guests. Wildflower feel.</p>"),
    note(w.carter, -1, ENQUIRY_NOTE_TITLE, "<p>Referred by the Doyles.</p>"),
    note(w.hart, -189, "Flowers they love", "<p>Garden roses, sweet peas and lots of soft green. No lilies.</p>"),
  ];
  const daySheets: (typeof t.daySheets.$inferInsert)[] = [
    {
      id: paper(w.hart, "day", -20), weddingId: w.hart, ceremonyTime: "13:00", arrivalTime: "08:00", takedown: "Next morning, 10am", venueContact: "Mel, venue coordinator, 01225 960111",
      customDetails: [{ label: "Florist access", value: "Side gate on Church Lane; van can park by the barn" }, { label: "Hire items out", value: "Arch frame, 12 gold candlesticks" }],
    },
  ];

  const proposals: (typeof t.proposals.$inferInsert)[] = [
    {
      id: paper(w.hart, "proposal", -175), weddingId: w.hart, sentOn: on(-170), canvaUrl: "https://www.canva.com/", names: "Sophie & James", date: on(32), venue: "The Old Rectory, Bath",
      sections: [
        section("Colour palette", "White and soft green, garden style"),
        section("Ceremony", "Arch installation, two pedestals, aisle meadow", [option("Ceremony flowers", 2600)]),
        section("Reception", "12 low table centres, top table garland", [option("Reception flowers", 1500)]),
        section("Personal flowers", "Bridal bouquet, 4 bridesmaids, 10 buttonholes", [option("Personal flowers", 700)]),
      ],
      fees: [{ label: "Set-up and breakdown", pricePence: 15000 }],
    },
    {
      id: paper(w.nair, "proposal", -10), weddingId: w.nair, sentOn: on(-5), canvaUrl: "https://www.canva.com/", names: "Priya & Tom", date: on(262), venue: "Hampton Barn",
      sections: [
        section("Colour palette", "Deep plum, blush and copper"),
        section("Ceremony installation", "Hanging installation over the barn floor", [option("Hanging cloud", 1800, "Dried and fresh blooms on a suspended frame")]),
        section("Bridal bouquet", "Loose and trailing", [option("Large", 150, "Garden roses, dahlias and ribbon"), option("Extra large", 200, "As large, with trailing amaranthus")]),
        section("Reception centres", "16 tables", [option("Tall and low mix", 2880, "8 tall, 8 low")]),
      ],
      fees: [{ label: "Travel", pricePence: 4500 }, { label: "Set-up and breakdown", pricePence: 25000 }],
    },
    {
      id: paper(w.doyle, "proposal", -285), weddingId: w.doyle, sentOn: on(-280), canvaUrl: "https://www.canva.com/", names: "Hannah & Mark", date: on(-46), venue: "Longmead Farm",
      sections: [section("Colour palette", "Peach, cream and dusty sage"), section("All flowers", "Ceremony, reception and personal flowers", [option("Wedding flowers", 4030)])],
    },
  ];

  let n = 1001;
  type Inv = typeof t.invoices.$inferInsert;
  const inv = (v: Omit<Inv, "number" | "id">): Inv => ({ ...v, id: paper(v.weddingId, "invoice", daysFrom(v.issuedOn!)), number: `INV-${n++}` });
  const invoices: Inv[] = [
    inv({ weddingId: w.doyle, label: "Doyle wedding", kind: "deposit", description: "Wedding deposit", amountPence: 40000, status: "paid", issuedOn: on(-260), dueOn: on(-246), paidAt: on(-258), stripeInvoiceId: "in_standin_inv1001" }),
    inv({ weddingId: w.hart, label: "Hart wedding", kind: "deposit", description: "Wedding deposit", amountPence: 50000, status: "paid", issuedOn: on(-150), dueOn: on(-136), paidAt: on(-148), stripeInvoiceId: "in_standin_inv1002" }),
    inv({ weddingId: w.doyle, label: "Doyle wedding", kind: "final", description: "Final balance", amountPence: 360000, status: "paid", issuedOn: on(-76), dueOn: on(-62), paidAt: on(-61), stripeInvoiceId: "in_standin_inv1003" }),
    inv({ weddingId: w.doyle, label: "Doyle wedding", kind: "extra", description: "Two extra buttonholes", amountPence: 3000, status: "sent", issuedOn: on(-40), dueOn: on(-26), stripeInvoiceId: "in_standin_inv1004" }),
  ];

  type Meeting = typeof t.meetings.$inferInsert;
  // A Meeting is written down a few days before it, or on the day for one long past.
  const meeting = (v: Omit<Meeting, "id">): Meeting => ({ ...v, id: paper(v.weddingId, "meeting", Math.min(daysFrom(v.date) - 3, -1)) });
  const meetings: Meeting[] = [
    meeting({ weddingId: w.ward, purpose: "initial_consultation", format: "call", date: on(-6), time: "11:00", notes: "They love peonies, no lilies. Soft whites and blush." }),
    meeting({ weddingId: w.ward, purpose: "follow_up", format: "venue", date: on(6), time: "11:00", notes: "Walk round St Mary's with the verger." }),
    meeting({ weddingId: w.nair, purpose: "follow_up", format: "call", date: on(2), time: "15:30", notes: "Go through the proposal." }),
    meeting({ weddingId: w.hart, purpose: "initial_consultation", format: "call", date: on(-190), time: "10:00" }),
  ];

  const timeOff: (typeof t.timeOff.$inferInsert)[] = [{ from: on(44), to: on(50), note: "Holiday" }];

  // D1 allows at most 100 bound values per statement, so insert a few rows at a time.
  const chunks = <T,>(rows: T[], size: number) => Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, i * size + size));
  const statements = [
    ...chunks(clients, 10).map((r) => d.insert(t.clients).values(r)),
    ...chunks(venues, 10).map((r) => d.insert(t.venues).values(r)),
    ...chunks(weddings, 3).map((r) => d.insert(t.weddings).values(r)),
    ...chunks(papers, 10).map((r) => d.insert(t.papers).values(r)),
    ...chunks(notes, 10).map((r) => d.insert(t.notes).values(r)),
    d.insert(t.daySheets).values(daySheets),
    ...chunks(proposals, 3).map((r) => d.insert(t.proposals).values(r)),
    ...chunks(invoices, 5).map((r) => d.insert(t.invoices).values(r)),
    ...chunks(meetings, 10).map((r) => d.insert(t.meetings).values(r)),
    d.insert(t.timeOff).values(timeOff),
  ];
  await d.batch(statements as [(typeof statements)[number], ...(typeof statements)[number][]]);
}
