import { describe, expect, it } from "vitest";
import { isCommonIn, isInSeason, isLocalNow, seasonMonths, seasonText } from "./season.js";

describe("season - when and where items are eaten", () => {
  it("should read seasons, also those wrapping over new year", () => {
    expect([...seasonMonths("6-8")]).toEqual([6, 7, 8]);
    expect([...seasonMonths("11-2")]).toEqual([11, 12, 1, 2]);
    expect(seasonMonths("all").size).toBe(12);
  });

  it("should shift the season six months south of the equator", () => {
    const strawberry = { season: "6-8", regions: ["all"] };
    expect(isInSeason(strawberry, 7, "sc")).toBe(true);
    expect(isInSeason(strawberry, 1, "sc")).toBe(false);
    expect(isInSeason(strawberry, 1, "oc")).toBe(true);
    expect(isInSeason(strawberry, 7, "oc")).toBe(false);
  });

  it("should know items common in a region and in season there now", () => {
    const cloudberry = { season: "7-8", regions: ["sc"] };
    const banana = { season: "all", regions: ["all"] };
    expect(isCommonIn(cloudberry, "sc")).toBe(true);
    expect(isCommonIn(cloudberry, "af")).toBe(false);
    expect(isCommonIn(banana, "af")).toBe(true);
    expect(isLocalNow(cloudberry, "sc", 8)).toBe(true);
    expect(isLocalNow(cloudberry, "sc", 12)).toBe(false);
    expect(isLocalNow(banana, "sc", 12)).toBe(true);
  });

  it("should describe the season in words", () => {
    expect(seasonText({ season: "11-2" })).toBe("Nov–Feb");
    expect(seasonText({ season: "all" })).toBe("All year");
  });
});
