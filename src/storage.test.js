import { describe, expect, it } from "vitest";
import { changePortions } from "./storage.js";

describe("storage - changing the log", () => {
  it("should add and remove portions in steps of a half, dropping empty days", () => {
    let log = {};
    log = changePortions(log, "2026-12-02", "carrot", 1);
    log = changePortions(log, "2026-12-02", "carrot", 0.5);
    log = changePortions(log, "2026-12-02", "apple", 1);
    expect(log).toEqual({ "2026-12-02": { carrot: 1.5, apple: 1 } });
    log = changePortions(log, "2026-12-02", "carrot", -2);
    expect(log).toEqual({ "2026-12-02": { apple: 1 } });
    log = changePortions(log, "2026-12-02", "apple", -1);
    expect(log).toEqual({});
  });

  it("should not change the log it was given", () => {
    const log = { "2026-12-01": { kale: 1 } };
    changePortions(log, "2026-12-01", "kale", 1);
    expect(log).toEqual({ "2026-12-01": { kale: 1 } });
  });
});
