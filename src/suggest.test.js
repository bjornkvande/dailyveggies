import { describe, expect, it } from "vitest";
import {
  candidatesFor,
  defaultGrid,
  eatMoreOf,
  picksForDay,
  portionShare,
  richIn,
} from "./suggest.js";

const targets = {
  nutrients: {
    fiber_g: 30,
    vitamin_c_mg: 100,
    folate_ug: 300,
    vitamin_a_ug: 800,
    potassium_mg: 3500,
    magnesium_mg: 350,
    vitamin_e_mg: 10,
    vitamin_b6_mg: 1.8,
    iron_mg: 9,
  },
};

function item(id, type, values, extra = {}) {
  return {
    id,
    type,
    portion_g: 100,
    countsAs5ADay: true,
    regions: ["all"],
    season: "all",
    ...values,
    ...extra,
  };
}

const kale = item("kale", "vegetable", {
  vitamin_c_mg: 90,
  folate_ug: 150,
  vitamin_a_ug: 600,
  fiber_g: 4,
});
const carrot = item("carrot", "vegetable", { vitamin_a_ug: 900, fiber_g: 3 });
const cucumber = item("cucumber", "vegetable", { vitamin_c_mg: 2, fiber_g: 1 });
const lentils = item("lentils", "vegetable", {
  folate_ug: 180,
  iron_mg: 3,
  fiber_g: 8,
  potassium_mg: 400,
});
const potato = item(
  "potato",
  "vegetable",
  { vitamin_c_mg: 20, fiber_g: 2 },
  { countsAs5ADay: false },
);
const orange = item("orange", "fruit", { vitamin_c_mg: 50, fiber_g: 2 });
const banana = item("banana", "fruit", { potassium_mg: 360, vitamin_b6_mg: 0.3 });
const blueberry = item("blueberry", "berry", { vitamin_c_mg: 10, fiber_g: 3, vitamin_e_mg: 1 });
const cloudberry = item(
  "cloudberry",
  "berry",
  { vitamin_c_mg: 100 },
  { regions: ["sc"], season: "7-8" },
);
const almonds = item(
  "almonds",
  "nut",
  { vitamin_e_mg: 25, magnesium_mg: 270, fiber_g: 12 },
  { portion_g: 20 },
);
const all = [
  kale,
  carrot,
  cucumber,
  lentils,
  potato,
  orange,
  banana,
  blueberry,
  cloudberry,
  almonds,
];

describe("suggest - picks for the day and what to eat more of", () => {
  it("should only suggest items that count, are common in the region and in season", () => {
    const ids = (list) => list.map(({ id }) => id);
    expect(ids(candidatesFor(all, "sc", 12))).not.toContain("potato");
    expect(ids(candidatesFor(all, "sc", 12))).not.toContain("cloudberry");
    expect(ids(candidatesFor(all, "sc", 7))).toContain("cloudberry");
    expect(ids(candidatesFor(all, "af", 7))).not.toContain("cloudberry");
  });

  it("should give the share of a daily target in one portion, at most a whole day", () => {
    expect(portionShare(orange, "vitamin_c_mg", targets)).toBeCloseTo(0.5);
    expect(portionShare(almonds, "vitamin_e_mg", targets)).toBeCloseTo(0.5); // 20 g portion
    expect(portionShare(carrot, "vitamin_a_ug", targets)).toBe(1);
    expect(portionShare(banana, "fiber_g", targets)).toBe(0); // not analysed
  });

  it("should pick three vegetables, two fruit or berries and a nut", () => {
    const candidates = candidatesFor(all, "sc", 12);
    const picks = picksForDay(candidates, targets, {
      coverage: {},
      recentPortions: {},
      day: "2026-12-02",
    });
    expect(picks).toHaveLength(6);
    expect(picks.slice(0, 3).map(({ type }) => type)).toEqual([
      "vegetable",
      "vegetable",
      "vegetable",
    ]);
    expect(["fruit", "berry"]).toContain(picks[3].type);
    expect(["fruit", "berry"]).toContain(picks[4].type);
    expect(picks[5].id).toBe("almonds");
    expect(picks).not.toContain(cucumber); // least nutritious vegetable
  });

  it("should keep the picks stable through a day", () => {
    const candidates = candidatesFor(all, "sc", 12);
    const recent = { coverage: {}, recentPortions: {}, day: "2026-12-02" };
    expect(picksForDay(candidates, targets, recent)).toEqual(
      picksForDay(candidates, targets, recent),
    );
  });

  it("should rotate away from items eaten a lot lately", () => {
    const candidates = candidatesFor(all, "sc", 12);
    const fresh = picksForDay(candidates, targets, {
      coverage: {},
      recentPortions: {},
      day: "2026-12-02",
    });
    const afterKaleWeek = picksForDay(candidates, targets, {
      coverage: {},
      recentPortions: { kale: 7 },
      day: "2026-12-02",
    });
    expect(fresh).toContain(kale);
    expect(afterKaleWeek).not.toContain(kale);
  });

  it("should list the least covered nutrients with the items richest in them", () => {
    const candidates = candidatesFor(all, "sc", 12);
    const coverage = {
      fiber_g: 0.9,
      vitamin_c_mg: 1.4, // covered, so not listed
      folate_ug: 0.2,
      vitamin_a_ug: 1,
      potassium_mg: 0.5,
      magnesium_mg: 0.6,
      vitamin_e_mg: 0.7,
      vitamin_b6_mg: 0.8,
      iron_mg: 0.95,
    };
    const more = eatMoreOf(candidates, targets, coverage, { count: 2, itemsEach: 2 });
    expect(more.map(({ key }) => key)).toEqual(["folate_ug", "potassium_mg"]);
    expect(more[0].items.map(({ id }) => id)).toEqual(["lentils", "kale"]);
  });

  it("should name what a portion is richest in, if it gives a tenth of a day or more", () => {
    expect(richIn(kale, targets)).toEqual(["vitamin_c_mg", "vitamin_a_ug"]); // 90% and 75%
    expect(richIn(lentils, targets, 3)).toEqual(["folate_ug", "iron_mg", "fiber_g"]);
    expect(richIn(cucumber, targets)).toEqual([]); // nothing reaches 10%
  });

  it("should start the grid with everyday staples common where you live", () => {
    expect(defaultGrid(all, "sc", 4)).toEqual(["banana", "carrot", "cucumber", "orange"]);
    expect(defaultGrid(all, "sc", 20)).toContain("cloudberry");
    expect(defaultGrid(all, "af", 20)).not.toContain("cloudberry"); // only eaten in Scandinavia
    expect(defaultGrid(all, "sc", 20)).not.toContain("lentils"); // not a staple
  });
});
