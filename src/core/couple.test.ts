import { describe, expect, it } from "vitest";
import { FOLDERS, isBooked, moveCouple, type Folder } from "./index";

const filed = (folder: Folder) => ({ folder, lostReason: null, lostNote: null });

describe("a couple's folder", () => {
  it("is one of Enquiries, Prospect, Booked, Done and Lost", () => {
    expect(FOLDERS).toEqual(["enquiries", "prospect", "booked", "done", "lost"]);
  });

  it("can be any folder, from any other, as the Florist chooses", () => {
    expect(moveCouple(filed("enquiries"), "done").folder).toBe("done");
    expect(moveCouple(filed("booked"), "enquiries").folder).toBe("enquiries");
    expect(moveCouple(filed("lost"), "prospect").folder).toBe("prospect");
  });

  it("refuses a folder that doesn't exist", () => {
    expect(() => moveCouple(filed("prospect"), "proposal" as Folder)).toThrow("That isn't a folder.");
  });

  it("keeps why they were lost while they are in Lost, and forgets it when they leave", () => {
    const lost = moveCouple(filed("prospect"), "lost", { reason: "over_budget", note: " Went for silk flowers " });
    expect(lost).toMatchObject({ folder: "lost", lostReason: "over_budget", lostNote: "Went for silk flowers" });
    expect(moveCouple(filed("prospect"), "lost")).toMatchObject({ folder: "lost", lostReason: null, lostNote: null });
    expect(moveCouple(lost, "prospect")).toMatchObject({ folder: "prospect", lostReason: null, lostNote: null });
  });

  it("is booked in Booked and Done", () => {
    expect(isBooked(filed("prospect"))).toBe(false);
    expect(isBooked(filed("booked"))).toBe(true);
    expect(isBooked(filed("done"))).toBe(true);
    expect(isBooked(filed("lost"))).toBe(false);
  });
});
