import { addDays, venueKey, type IsoDate, type EntryKind, type ProposalSection } from "@/core";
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
    d.delete(t.entries),
    d.delete(t.couples),
    d.delete(t.timeOff),
    d.delete(t.venues),
    d.delete(t.photos),
    d.delete(t.photoAlbums),
  ]);
}

const option = (pounds: number, description = "") => ({ description, pricePence: pounds * 100 });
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
    { id: w.patel, names: "Anita Patel", email: "anita.p@example.com", roughDate: "Summer next year", folder: "enquiries", source: "website", createdAt: asked(-3) },
    { id: w.carter, names: "Ben & Rosie Carter", phone: "07700 900777", date: on(300), venueId: venue("Orchard House"), folder: "enquiries", source: "referral", createdAt: asked(-1) },
    { id: w.thompson, names: "Mia Thompson", email: "mia.t@example.com", folder: "lost", source: "email", lostReason: "no_reply", createdAt: asked(-30) },
  ];

  // Every Entry's envelope, made as each record is (ADR 0009).
  const entries: (typeof t.entries.$inferInsert)[] = [];
  const entry = (coupleId: string, kind: EntryKind, made: number, title: string | null = null) => {
    const entryId = id();
    entries.push({ id: entryId, coupleId, kind, title, createdAt: asked(made), updatedAt: asked(made) });
    return entryId;
  };
  const note = (coupleId: string, made: number, title: string, body: string) => ({ id: entry(coupleId, "note", made, title), coupleId, body });
  const enquiry = (coupleId: string, made: number, message: string) => ({ id: entry(coupleId, "enquiry", made), coupleId, message });
  const enquiries: (typeof t.enquiries.$inferInsert)[] = [
    enquiry(w.hart, -200, "<p>Hello! We're getting married at the Old Rectory and would love garden-style flowers.</p>"),
    enquiry(w.ward, -12, "<p>Found you on Instagram. We love peonies.</p>"),
    enquiry(w.patel, -3, "<p>Small wedding, about 40 guests. Wildflower feel.</p>"),
    enquiry(w.carter, -1, "<p>Referred by the Doyles.</p>"),
  ];
  const notes: (typeof t.notes.$inferInsert)[] = [note(w.hart, -189, "Flowers they love", "<p>Garden roses, sweet peas and lots of soft green. No lilies.</p>")];
  const links: (typeof t.links.$inferInsert)[] = [{ id: entry(w.hart, "link", -185, "Their Pinterest board"), coupleId: w.hart, url: "https://www.pinterest.com/" }];
  const daySheets: (typeof t.daySheets.$inferInsert)[] = [
    {
      id: entry(w.hart, "day", -20), coupleId: w.hart, ceremonyTime: "13:00", arrivalTime: "08:00", takedown: "Next morning, 10am", venueContact: "Mel, venue coordinator, 01225 960111",
      customDetails: [{ label: "Florist access", value: "Side gate on Church Lane; van can park by the barn" }, { label: "Hire items out", value: "Arch frame, 12 gold candlesticks" }],
    },
  ];

  // Proposals with enough in them to fill the pages: long and short descriptions, single prices,
  // per-unit prices, choices made and still open, and Sections that only describe. The Doyles'
  // was made by hand in Canva, so only its link and price are kept.
  const p = (...paragraphs: string[]) => paragraphs.map((t) => `<p>${t}</p>`).join("");
  const perUnit = (each: number, quantity: number, description = "") => ({ ...option(each, description), quantity });
  const proposals: (typeof t.proposals.$inferInsert)[] = [
    {
      id: entry(w.hart, "proposal", -175), coupleId: w.hart, names: "Sophie & James", date: on(32), venue: "The Old Rectory, Bath",
      palette: p("Whites and soft greens, with the odd blush bloom to warm it."), paletteColours: ["#f7f4ec", "#dfe5d3", "#a9b79a", "#6f7f5f", "#e9cfc4"],
      style: p("Relaxed English garden: loose, airy shapes that look freshly gathered, with plenty of foliage and movement."),
      flowers: p("Garden roses, sweet peas, astrantia, cosmos, white stocks, scabious, ammi, jasmine trails, olive and eucalyptus"),
      notes: p("Everything delivered to The Old Rectory by 10am on the morning of the wedding.", "Hired vases and candlesticks collected the following morning."),
      sections: [
        { ...section("The Bridal Bouquet", p("A loose, hand-tied bouquet with garden roses and sweet peas at its heart, trailing jasmine and fine grasses for movement.", "Stems wrapped in silk ribbon in a soft sage, left long to fall."), [option(220)]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Bridesmaids Bouquets (4)", p("Smaller, simpler versions of the bridal bouquet, so the party feels of a piece without copying it."), [perUnit(75, 4, "Hand-tied, with ribbon to match the bride's")]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Buttonholes (10)", p("Single garden rose with a sprig of olive. The groom's has a touch of jasmine so it stands apart."), [perUnit(9, 10, "Bound with twine, fixed with pearl pins")]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Arch", p("A full meadow-style arch framing the two of you at the end of the aisle, heavier on one side and tumbling down to the grass.", "Built on the venue's own frame, with foliage first and roses, cosmos and grasses worked through."), [option(1450, "Full arch, both sides"), option(950, "Asymmetric: one corner and the base")], 0), part: "The Ceremony" },
        { ...section("The Aisle", p("Low meadow boxes along both sides of the aisle, which move to the reception afterwards."), [perUnit(45, 8)]), part: "The Ceremony" },
        { ...section("The Tables (12)", p("Low arrangements in clear glass, kept under eye level so everyone can talk across the table."), [perUnit(65, 12, "Low vase arrangements"), perUnit(48, 12, "Bud vase clusters, three to a table")]), part: "The Reception" },
        { ...section("The Top Table", p("A long garland of foliage and loose blooms along the front edge, with tea lights in between."), [option(380)]), part: "The Reception" },
        { ...section("A note on the venue", p("The Old Rectory asks for no open flames in the house; candles are in glass on the lawn only.")), part: "The Reception" },
      ],
      fees: [{ label: "Delivery and set-up", pricePence: 15000 }, { label: "Collection the next morning", pricePence: 6000 }],
    },
    {
      id: entry(w.nair, "proposal", -10), coupleId: w.nair, names: "Priya & Tom", date: on(262), venue: "Hampton Barn",
      palette: p("Deep plum, blush and copper, with dark foliage to ground it."), paletteColours: ["#5b2a3c", "#e7c1bd", "#b8734a", "#2f3a2c"],
      style: p("Moody and romantic, with velvety textures and loose, trailing shapes. Rich enough to hold its own against the barn's dark beams."),
      flowers: p("Dahlias, garden roses, ranunculus, scabious, cosmos, amaranthus, smoke bush and copper beech"),
      notes: p("Everything delivered to Hampton Barn on the morning of the wedding."),
      sections: [
        { ...section("The Bridal Bouquet", p("Loose and trailing, with the darkest dahlias at the centre and blush roses towards the edges.", "Amaranthus left long so it sways as you walk."), [option(150, "Large: garden roses, dahlias and ribbon"), option(200, "Extra large, with trailing amaranthus")]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Buttonholes", p("A single ranunculus with copper beech."), [perUnit(8, 6)]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Flower Crowns (2)", p("Half crowns for the flower girls, in blush and cream so they're light to wear."), [perUnit(35, 2)]), part: "The Bridal Party & Groomsmen" },
        { ...section("The Hanging Installation", p("A suspended cloud of dried and fresh blooms over the dance floor, hung from the barn's middle beam.", "Built on site the morning of the wedding; it needs the venue's scissor lift booked from 8am."), [option(1800, "Dried and fresh blooms on a suspended frame")]), part: "The Ceremony" },
        { ...section("The Tables (16)", p("A mix of tall and low, so the room has height without blocking anyone."), [option(2880, "8 tall, 8 low"), option(2240, "All low")]), part: "The Reception" },
        { ...section("The Cake", p("A few loose stems tucked into the cake on the day, food-safe and wrapped.")), part: "The Reception" },
      ],
      fees: [{ label: "Travel", pricePence: 4500 }, { label: "Set-up and breakdown", pricePence: 25000 }],
    },
    {
      id: entry(w.doyle, "proposal", -285), coupleId: w.doyle, madeIn: "canva", canvaUrl: "https://www.canva.com/", canvaPricePence: 403000, names: "Hannah & Mark", date: on(-46), venue: "Longmead Farm",
      palette: "Peach, cream and dusty sage", paletteColours: ["#f2c4a6", "#f3ead7", "#a3ad94"],
    },
  ];

  let n = 1001;
  type Inv = typeof t.invoices.$inferInsert;
  const inv = (v: Omit<Inv, "number" | "id">): Inv => ({ ...v, id: entry(v.coupleId, "invoice", daysFrom(v.issuedOn!)), number: `INV-${n++}` });
  const invoices: Inv[] = [
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "deposit", description: "Wedding deposit", amountPence: 40000, status: "paid", issuedOn: on(-260), dueOn: on(-246), paidAt: on(-258), stripeInvoiceId: "in_standin_inv1001" }),
    inv({ coupleId: w.hart, label: "Sophie & James Hart", kind: "deposit", description: "Wedding deposit", amountPence: 50000, status: "paid", issuedOn: on(-150), dueOn: on(-136), paidAt: on(-148), stripeInvoiceId: "in_standin_inv1002" }),
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "final", description: "Final balance", amountPence: 360000, status: "paid", issuedOn: on(-76), dueOn: on(-62), paidAt: on(-61), stripeInvoiceId: "in_standin_inv1003" }),
    inv({ coupleId: w.doyle, label: "Hannah & Mark Doyle", kind: "extra", description: "Two extra buttonholes", amountPence: 3000, status: "sent", issuedOn: on(-40), dueOn: on(-26), stripeInvoiceId: "in_standin_inv1004" }),
    // Her own Wedding invoice, sent herself, with the Deposit in and the balance still to come.
    inv({ coupleId: w.nair, label: "Priya Nair & Tom Ellis", kind: "wedding", description: "Wedding flowers", amountPence: 480000, depositPence: 120000, status: "sent", issuedOn: on(-5), depositDueOn: on(9), depositPaidAt: on(-2), dueOn: on(232) }),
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
    ...chunks(entries, 10).map((r) => d.insert(t.entries).values(r)),
    ...chunks(enquiries, 10).map((r) => d.insert(t.enquiries).values(r)),
    ...chunks(notes, 10).map((r) => d.insert(t.notes).values(r)),
    d.insert(t.links).values(links),
    d.insert(t.daySheets).values(daySheets),
    ...chunks(proposals, 3).map((r) => d.insert(t.proposals).values(r)),
    ...chunks(invoices, 5).map((r) => d.insert(t.invoices).values(r)),
    ...chunks(meetings, 10).map((r) => d.insert(t.meetings).values(r)),
    d.insert(t.timeOff).values(timeOff),
    // The Gallery's Albums, empty: photos are her own, added on the Gallery page.
    d.insert(t.photoAlbums).values(["Flowers", "Ceremonies", "Bridal bouquets", "Buttonholes"].map((name) => ({ id: id(), name }))),
  ];
  await d.batch(statements as [(typeof statements)[number], ...(typeof statements)[number][]]);
}
