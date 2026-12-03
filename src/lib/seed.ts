import { addDays, readyToInvoice, venueKey, type IsoDate } from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

/** Deletes every record. */
export async function clearAll() {
  const d = db();
  await d.batch([
    d.delete(t.insightSnapshots),
    d.delete(t.invoices),
    d.delete(t.proposals),
    d.delete(t.quotes),
    d.delete(t.consultations),
    d.delete(t.skippedVisits),
    d.delete(t.contractPauses),
    d.delete(t.visitMoves),
    d.delete(t.dayPlans),
    d.delete(t.jobs),
    d.delete(t.contracts),
    d.delete(t.timeOff),
    d.delete(t.venues),
    d.delete(t.clients),
  ]);
}

/** Replaces everything with believable sample data, dated around today. */
export async function loadSampleData(today: IsoDate) {
  await clearAll();
  const d = db();
  const on = (days: number) => addDays(today, days);
  const id = () => crypto.randomUUID();

  const c = {
    hart: id(), nair: id(), ward: id(), doyle: id(), brooks: id(), grove: id(), larkfield: id(),
    kettle: id(), northbank: id(), marlow: id(), saltway: id(), patel: id(), carter: id(),
  };
  const clients: (typeof t.clients.$inferInsert)[] = [
    { id: c.hart, name: "Sophie & James Hart", kind: "couple", email: "sophie.hart@example.com", phone: "07700 900111" },
    { id: c.nair, name: "Priya Nair & Tom Ellis", kind: "couple", email: "priya.nair@example.com", phone: "07700 900222" },
    { id: c.ward, name: "Lucy Ward", kind: "couple", email: "lucy.ward@example.com", phone: "07700 900333" },
    { id: c.doyle, name: "Hannah & Mark Doyle", kind: "couple", email: "hannah.doyle@example.com", phone: "07700 900444" },
    { id: c.brooks, name: "Ella Brooks", kind: "couple", email: "ella.brooks@example.com", phone: "07700 900555" },
    { id: c.grove, name: "The Grove Hotel", kind: "business", email: "ops@grovehotel.example", phone: "01632 960101" },
    { id: c.larkfield, name: "Larkfield Dental", kind: "business", email: "frontdesk@larkfield.example", phone: "01632 960202" },
    { id: c.kettle, name: "The Copper Kettle", kind: "business", email: "landlord@copperkettle.example", phone: "01632 960303" },
    { id: c.northbank, name: "Northbank Studio", kind: "business", email: "hello@northbank.example", phone: "01632 960404" },
    { id: c.marlow, name: "Marlow & Finch Solicitors", kind: "business", email: "office@marlowfinch.example", phone: "01632 960505" },
    { id: c.saltway, name: "Saltway Brewery", kind: "business", email: "events@saltway.example", phone: "01632 960606" },
    { id: c.patel, name: "Anita Patel", kind: "individual", email: "anita.p@example.com", phone: "07700 900666" },
    { id: c.carter, name: "Ben Carter", kind: "individual", email: "ben.carter@example.com", phone: "07700 900777" },
  ];

  const k = { grove: id(), larkfield: id(), marlow: id() };
  const j = {
    hart: id(), nair: id(), ward: id(), doyle: id(), brooks: id(), groveXmas: id(),
    kettle: id(), northbank: id(), saltway: id(), patel: id(), carter: id(),
  };
  const groveStart = on(-89);
  const larkStart = on(-84);
  const seedContracts: (Omit<typeof t.contracts.$inferInsert, "venueId"> & { venue?: string })[] = [
    { id: k.grove, clientId: c.grove, title: "The Grove Hotel contract", venue: "The Grove Hotel", stage: "Active", startDate: groveStart, everyDays: 14, perVisitPence: 18000, billing: "monthly", notes: "Lobby and restaurant flowers." },
    { id: k.larkfield, clientId: c.larkfield, title: "Larkfield Dental contract", venue: "Larkfield Dental", stage: "Active", startDate: larkStart, everyDays: 14, perVisitPence: 9500, billing: "per_visit", notes: "One reception arrangement." },
    { id: k.marlow, clientId: c.marlow, title: "Marlow & Finch Solicitors contract", venue: "Marlow & Finch, High St", stage: "Quoted", startDate: on(40), everyDays: 14, billing: "monthly" },
  ];
  const seedJobs: (Omit<typeof t.jobs.$inferInsert, "venueId"> & { venue?: string })[] = [
    { id: j.hart, clientId: c.hart, type: "wedding", title: "Hart wedding", venue: "The Old Rectory, Bath", stage: "Deposit taken & booked", date: on(192), valuePence: 480000, budgetPence: 450000, notes: "Arrive 08:00. Ceremony at 13:00." },
    { id: j.nair, clientId: c.nair, type: "wedding", title: "Nair & Ellis wedding", venue: "Hampton Barn", stage: "Proposal", date: on(262), valuePence: 620000, budgetPence: 500000 },
    { id: j.ward, clientId: c.ward, type: "wedding", title: "Ward wedding", venue: "St Mary's, Frome", stage: "Consultation", date: on(150), valuePence: 350000, budgetPence: 300000 },
    { id: j.doyle, clientId: c.doyle, type: "wedding", title: "Doyle wedding", venue: "Longmead Farm", stage: "Done", date: on(-46), valuePence: 390000 },
    { id: j.brooks, clientId: c.brooks, type: "wedding", title: "Brooks wedding", venue: "Riverside Hall", stage: "Proposal", lostReason: "budget", lostOn: on(-20), date: on(129), valuePence: 280000 },
    { id: j.groveXmas, clientId: c.grove, contractId: k.grove, type: "event", title: "The Grove Hotel Christmas display", venue: "The Grove Hotel", stage: "Quoted", date: on(18) },
    { id: j.kettle, clientId: c.kettle, type: "event", title: "Christmas wreath workshop", venue: "The Copper Kettle", stage: "Booked", date: on(8), valuePence: 72000, notes: "Arrive any time after 16:00 to lay the tables." },
    { id: j.northbank, clientId: c.northbank, type: "event", title: "Studio launch party", venue: "Northbank Studio", stage: "Booked", date: on(16), valuePence: 115000 },
    { id: j.saltway, clientId: c.saltway, type: "event", title: "Autumn tasting night", venue: "Saltway Brewery", stage: "Done", date: on(-26), valuePence: 64000 },
    { id: j.patel, clientId: c.patel, type: "order", title: "Sympathy wreath", venue: "Delivered to Hillside Chapel", date: on(-12), valuePence: 8500 },
    { id: j.carter, clientId: c.carter, type: "order", title: "Anniversary bouquet", venue: "Collection from studio", date: on(2), valuePence: 6500 },
  ];

  const venueNames = [...new Set([...seedContracts, ...seedJobs].flatMap((sj) => (sj.venue ? [sj.venue] : [])))];
  const venues = venueNames.map((name) => ({ id: id(), name, key: venueKey(name) }));
  const venueId = (name: string | undefined) => venues.find((v) => v.name === name)?.id ?? null;
  const contracts: (typeof t.contracts.$inferInsert)[] = seedContracts.map(({ venue, ...sk }) => ({ ...sk, venueId: venueId(venue) }));
  const jobs: (typeof t.jobs.$inferInsert)[] = seedJobs.map(({ venue, ...sj }) => ({ ...sj, venueId: venueId(venue) }));

  let n = 1001;
  type Inv = typeof t.invoices.$inferInsert;
  const inv = (v: Omit<Inv, "number">): Inv => ({ ...v, number: `INV-${n++}` });
  const invoices: Inv[] = [
    inv({ jobId: j.doyle, kind: "deposit", description: "Wedding deposit", amountPence: 97500, status: "paid", issuedOn: on(-260), dueOn: on(-246), paidAt: on(-258) }),
    inv({ jobId: j.hart, kind: "deposit", description: "Wedding deposit", amountPence: 120000, status: "paid", issuedOn: on(-150), dueOn: on(-136), paidAt: on(-148) }),
    inv({ jobId: j.doyle, kind: "final", description: "Final balance", amountPence: 292500, status: "paid", issuedOn: on(-76), dueOn: on(-62), paidAt: on(-61) }),
    inv({ jobId: j.saltway, kind: "one_off", description: "Event flowers", amountPence: 64000, status: "paid", issuedOn: on(-26), dueOn: on(-12), paidAt: on(-19) }),
    inv({ jobId: j.patel, kind: "one_off", description: "Sympathy wreath", amountPence: 8500, status: "paid", issuedOn: on(-13), dueOn: on(-13), paidAt: on(-13) }),
    inv({ jobId: j.northbank, kind: "one_off", description: "Launch party flowers", amountPence: 115000, status: "sent", issuedOn: on(-7), dueOn: on(7) }),
    inv({ jobId: j.carter, kind: "one_off", description: "Anniversary bouquet", amountPence: 6500, status: "sent", issuedOn: on(-20), dueOn: on(-6) }),
    inv({ jobId: j.kettle, kind: "one_off", description: "Wreath workshop, 12 places", amountPence: 72000, status: "draft" }),
  ];

  // Contract history: everything invoiced and paid except the most recent month or visit.
  const grove = readyToInvoice({ schedule: { startDate: groveStart, everyDays: 14 }, skipped: [], perVisitPence: 18000, billing: "monthly" }, [], today);
  for (const r of grove.slice(0, -1)) {
    if (r.kind !== "monthly") continue;
    const end = addDays(`${r.period}-01`, 31).slice(0, 8) + "01";
    invoices.push(inv({ contractId: k.grove, kind: "monthly", description: `Visits in ${r.period} (${r.visits.length})`, amountPence: r.amountPence, status: "paid", period: r.period, issuedOn: end, dueOn: addDays(end, 14), paidAt: addDays(end, 6) }));
  }
  const lark = readyToInvoice({ schedule: { startDate: larkStart, everyDays: 14 }, skipped: [], perVisitPence: 9500, billing: "per_visit" }, [], today);
  lark.forEach((r, i) => {
    if (r.kind !== "visit") return;
    const last = i === lark.length - 1;
    invoices.push(inv({ contractId: k.larkfield, kind: "visit", description: `Visit on ${r.visitDate}`, amountPence: r.amountPence, status: last ? "sent" : "paid", visitDate: r.visitDate, issuedOn: r.visitDate, dueOn: addDays(r.visitDate, 14), paidAt: last ? null : addDays(r.visitDate, 7) }));
  });

  const proposals: (typeof t.proposals.$inferInsert)[] = [
    { jobId: j.doyle, status: "accepted", sentOn: on(-280), canvaUrl: "https://www.canva.com/", sections: { palette: "Peach, cream and dusty sage" } },
    { jobId: j.hart, status: "accepted", sentOn: on(-170), canvaUrl: "https://www.canva.com/", sections: { palette: "White and soft green, garden style", ceremony: "Arch installation, two pedestals, aisle meadow", reception: "12 low table centres, top table garland", personal: "Bridal bouquet, 4 bridesmaids, 10 buttonholes" } },
    {
      jobId: j.nair, status: "sent", sentOn: on(-5), canvaUrl: "https://www.canva.com/",
      names: "Priya & Tom", date: on(262), venue: "Hampton Barn", depositPercent: 10,
      sections: [
        { title: "Colour palette", description: "Deep plum, blush and copper", options: [], chosen: null },
        { title: "Ceremony installation", description: "Hanging installation over the barn floor", options: [{ label: "Hanging cloud", description: "Dried and fresh blooms on a suspended frame", pricePence: 180000 }], chosen: null },
        { title: "Bridal bouquet", description: "Loose and trailing", options: [{ label: "Large", description: "Garden roses, dahlias and ribbon", pricePence: 15000 }, { label: "Extra large", description: "As large, with trailing amaranthus", pricePence: 20000 }], chosen: null },
        { title: "Reception centres", description: "16 tables", options: [{ label: "Tall and low mix", description: "8 tall, 8 low", pricePence: 288000 }], chosen: null },
      ],
      fees: [{ label: "Travel", pricePence: 4500 }, { label: "Set-up and breakdown", pricePence: 25000 }],
    },
  ];

  const quotes: (typeof t.quotes.$inferInsert)[] = [
    { contractId: k.grove, title: "Quote", status: "accepted", sentOn: on(-100), lines: [{ description: "Lobby and restaurant flowers, per visit", pricePence: 18000 }] },
    { contractId: k.larkfield, title: "Quote", status: "accepted", sentOn: on(-95), lines: [{ description: "Reception arrangement, per visit", pricePence: 9500 }] },
    { contractId: k.marlow, title: "Quote", status: "sent", sentOn: on(-8), lines: [{ description: "Reception arrangement, per visit", pricePence: 9500 }, { description: "Two meeting-room vases, per visit", pricePence: 4500 }], notes: "Fortnightly, from the start of next quarter." },
    { jobId: j.groveXmas, title: "Quote", status: "sent", sentOn: on(-3), lines: [{ description: "Christmas tree dressing, lobby", pricePence: 65000 }, { description: "Fireplace garland and wreaths", pricePence: 38000 }] },
    { jobId: j.kettle, title: "Quote", status: "accepted", sentOn: on(-30), lines: [{ description: "Wreath workshop, 12 places at £60", pricePence: 72000 }] },
    { jobId: j.northbank, title: "Quote", status: "replaced", sentOn: on(-40), lines: [{ description: "Launch party flowers", pricePence: 135000 }] },
    { jobId: j.northbank, title: "Quote 2", status: "accepted", sentOn: on(-28), lines: [{ description: "Launch party flowers, smaller bar pieces", pricePence: 115000 }] },
    { jobId: j.saltway, title: "Quote", status: "accepted", sentOn: on(-60), lines: [{ description: "Tasting night table flowers", pricePence: 64000 }] },
  ];

  const consultations: (typeof t.consultations.$inferInsert)[] = [
    { clientId: c.nair, jobId: j.nair, mode: "video", date: on(2), time: "15:30", title: "Proposal follow-up call" },
    { clientId: c.marlow, contractId: k.marlow, mode: "in_person", date: on(5), time: "10:00", title: "Site visit" },
    { clientId: c.ward, jobId: j.ward, mode: "video", date: on(-6), time: "11:00", title: "Wedding consultation", notes: "They love peonies, no lilies. Soft whites and blush." },
    { clientId: c.ward, jobId: j.ward, mode: "in_person", date: on(6), time: "11:00", title: "Venue walk-round" },
  ];

  const timeOff: (typeof t.timeOff.$inferInsert)[] = [{ from: on(24), to: on(30), note: "Holiday" }];

  // D1 allows at most 100 bound values per statement, so insert a few rows at a time.
  const chunks = <T,>(rows: T[], size: number) =>
    Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, i * size + size));
  const statements = [
    ...chunks(clients, 10).map((r) => d.insert(t.clients).values(r)),
    ...chunks(venues, 10).map((r) => d.insert(t.venues).values(r)),
    ...chunks(contracts, 5).map((r) => d.insert(t.contracts).values(r)),
    ...chunks(jobs, 5).map((r) => d.insert(t.jobs).values(r)),
    ...chunks(invoices, 5).map((r) => d.insert(t.invoices).values(r)),
    ...chunks(proposals, 10).map((r) => d.insert(t.proposals).values(r)),
    ...chunks(quotes, 5).map((r) => d.insert(t.quotes).values(r)),
    d.insert(t.timeOff).values(timeOff),
    ...chunks(consultations, 10).map((r) => d.insert(t.consultations).values(r)),
    d.insert(t.dayPlans).values({
      jobId: j.hart, deliveryTime: "08:00",
      onSiteContact: "Mel, venue coordinator", access: "Side gate on Church Lane; van can park by the barn",
      hireItems: "Arch frame, 12 gold candlesticks, 6 bud vases", freelancers: "Jo helping with set-up, 08:00 to 12:00",
    }),
  ];
  await d.batch(statements as [(typeof statements)[number], ...(typeof statements)[number][]]);
}
