import { describe, expect, it } from "vitest";
import { checkArchive, withoutArchived } from "./index";

describe("archiving", () => {
  it("refuses a job whose invoices aren't all void", () => {
    expect(() => checkArchive("job", [{ status: "void" }, { status: "draft" }])).toThrow("Void this job's invoices before archiving it.");
    expect(() => checkArchive("client", [{ status: "paid" }])).toThrow("Void this client's invoices before archiving the client.");
  });

  it("allows a job with no invoices, or only void ones", () => {
    expect(() => checkArchive("job", [])).not.toThrow();
    expect(() => checkArchive("job", [{ status: "void" }])).not.toThrow();
  });
});

describe("the book without archived records", () => {
  const book = {
    clients: [
      { id: "ada", archivedOn: null },
      { id: "old", archivedOn: "2030-01-01" },
    ],
    jobs: [
      { id: "kept", clientId: "ada", archivedOn: null },
      { id: "binned", clientId: "ada", archivedOn: "2030-01-02" },
      { id: "olds", clientId: "old", archivedOn: null },
    ],
    invoices: [{ jobId: "kept" }, { jobId: "binned" }, { jobId: "olds" }],
    proposals: [{ jobId: "binned" }],
    dayPlans: [{ jobId: "olds" }],
    consultations: [
      { clientId: "ada", jobId: null },
      { clientId: "ada", jobId: "binned" },
      { clientId: "old", jobId: null },
    ],
  };

  it("leaves out archived clients and jobs, and everything that belongs to them", () => {
    const live = withoutArchived(book);
    expect(live.clients.map((c) => c.id)).toEqual(["ada"]);
    expect(live.jobs.map((j) => j.id)).toEqual(["kept"]);
    expect(live.invoices).toEqual([{ jobId: "kept" }]);
    expect(live.proposals).toEqual([]);
    expect(live.dayPlans).toEqual([]);
    expect(live.consultations).toEqual([{ clientId: "ada", jobId: null }]);
  });

  it("lists what is archived, with a client's jobs going with the client", () => {
    const { archived } = withoutArchived(book);
    expect(archived.clients.map((c) => c.id)).toEqual(["old"]);
    expect(archived.jobs.map((j) => j.id)).toEqual(["binned"]);
  });
});
