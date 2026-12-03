import { describe, expect, it } from "vitest";
import { newConsultation, parseClockTime } from "./index";

describe("clock times", () => {
  it("reads a time of day as HH:MM", () => {
    expect(parseClockTime("14:30")).toBe("14:30");
    expect(parseClockTime("9:05")).toBe("09:05");
    expect(parseClockTime("00:00")).toBe("00:00");
  });

  it("reads nothing from a blank or impossible time", () => {
    expect(parseClockTime("")).toBeNull();
    expect(parseClockTime("24:00")).toBeNull();
    expect(parseClockTime("10:60")).toBeNull();
    expect(parseClockTime("ten")).toBeNull();
    expect(parseClockTime("10:00; drop table")).toBeNull();
  });
});

describe("adding a consultation", () => {
  const base = { clientId: "c1", job: null, mode: "video" as const, date: "2030-02-01", time: "10:00", title: "First chat", notes: null };

  it("keeps the date and time of a video or in-person consultation", () => {
    expect(newConsultation(base)).toEqual({ clientId: "c1", jobId: null, contractId: null, mode: "video", date: "2030-02-01", time: "10:00", title: "First chat", notes: null });
  });

  it("needs a date, and a real time if one is given", () => {
    expect(() => newConsultation({ ...base, date: null })).toThrow("Pick a date for the consultation.");
    expect(() => newConsultation({ ...base, time: "25:00" })).toThrow("Enter the time like 14:30.");
    expect(newConsultation({ ...base, time: "" }).time).toBeNull();
  });

  it("links it only to one of the client's own jobs, and calls it a consultation when untitled", () => {
    expect(newConsultation({ ...base, job: { id: "j1", clientId: "c1" }, title: "" })).toMatchObject({ jobId: "j1", title: "Consultation" });
    expect(() => newConsultation({ ...base, job: { id: "j2", clientId: "c2" } })).toThrow("That job is for another client.");
    expect(newConsultation({ ...base, contract: { id: "k1", clientId: "c1" } })).toMatchObject({ jobId: null, contractId: "k1" });
    expect(() => newConsultation({ ...base, contract: { id: "k2", clientId: "c2" } })).toThrow("That contract is for another client.");
  });
});
