import { describe, expect, it } from "vitest";
import { compareMoveSequence, createMoveSession, normalizeMove } from "./spike";

describe("BLE spike move adapter", () => {
  it("normalizes decoded move values", () => expect(normalizeMove("  R2  ")).toBe("R2"));
  it("accepts quarter, inverse, and half-turn notation in order", () => {
    expect(compareMoveSequence(["R", "R'", "R2"], ["R", "R'", "R2"]).passed).toBe(true);
  });
  it("reports the first ordering or length mismatch", () => {
    expect(compareMoveSequence(["R", "U"], ["R", "F"]).mismatchIndex).toBe(1);
    expect(compareMoveSequence(["R", "U"], ["R"]).passed).toBe(false);
  });
  it("starts a new session without replaying stale moves", () => {
    const session = createMoveSession(); session.add("R"); expect(session.list()).toEqual(["R"]);
    session.reset(); expect(session.list()).toEqual([]); session.add("U2"); expect(session.list()).toEqual(["U2"]);
  });
});
