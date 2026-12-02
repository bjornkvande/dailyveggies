import { describe, expect, it } from "vitest";
import {
  dateKey,
  eatenCount,
  nutrientCoverage,
  summarizeDay,
  summarizeWeek,
  varietyCount,
} from "./progress.js";

const items = [
  {
    id: "carrot",
    type: "vegetable",
    countsAs5ADay: true,
    portion_g: 80,
    kcal: 25,
    vitamin_c_mg: 1,
    fiber_g: 2,
  },
  {
    id: "potato",
    type: "vegetable",
    countsAs5ADay: false,
    portion_g: 150,
    kcal: 70,
    vitamin_c_mg: 10,
    fiber_g: 1,
  },
  {
    id: "apple",
    type: "fruit",
    countsAs5ADay: true,
    portion_g: 125,
    kcal: 46,
    vitamin_c_mg: 2,
    fiber_g: 3,
  },
  {
    id: "strawberry",
    type: "berry",
    countsAs5ADay: true,
    portion_g: 100,
    kcal: 32,
    vitamin_c_mg: 60,
    fiber_g: null, // fibre not analysed
  },
  {
    id: "almonds",
    type: "nut",
    countsAs5ADay: true,
    portion_g: 20,
    kcal: 600,
    vitamin_c_mg: 0,
    fiber_g: 10,
  },
];
const itemsById = new Map(items.map((item) => [item.id, item]));

describe("progress - summing up what has been eaten", () => {
  it("should sum grams per group, leaving potatoes out of 5 a day", () => {
    const day = summarizeDay(
      { carrot: 2, potato: 1, apple: 1, strawberry: 0.5, almonds: 1 },
      itemsById,
    );
    expect(day.vegetablesG).toBe(160);
    expect(day.fruitBerriesG).toBe(175);
    expect(day.nutsG).toBe(20);
    expect(day.produceG).toBe(335);
    expect(varietyCount(day, itemsById)).toBe(3); // carrot, apple and strawberry
    expect(eatenCount(day, itemsById)).toBe(4); // and almonds, but not potatoes
  });

  it("should sum nutrients per portion and treat unknown values as nothing", () => {
    const day = summarizeDay({ carrot: 1, strawberry: 1 }, itemsById);
    expect(day.nutrients.vitamin_c_mg).toBeCloseTo(0.8 + 60);
    expect(day.nutrients.fiber_g).toBeCloseTo(1.6);
    expect(day.kcal).toBeCloseTo(20 + 32);
  });

  it("should ignore removed portions and unknown items", () => {
    const day = summarizeDay({ carrot: 0, banana: 2 }, itemsById);
    expect(day.itemIds).toEqual([]);
    expect(day.produceG).toBe(0);
  });

  it("should sum the seven days up to a date, oldest first", () => {
    const log = {
      "2026-11-25": { apple: 1 }, // eight days back, outside the week
      "2026-11-26": { apple: 1 },
      "2026-11-30": { carrot: 1, apple: 1 },
      "2026-12-02": { strawberry: 1 },
    };
    const week = summarizeWeek(log, new Date(2026, 11, 2), itemsById);
    expect(week.days.map((day) => dateKey(day.date))).toEqual([
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
    ]);
    expect(week.days.map((day) => day.produceG)).toEqual([125, 0, 0, 0, 205, 0, 100]);
    expect(week.totals.produceG).toBe(430);
    expect(week.variety).toBe(3);
  });

  it("should give nutrient coverage against the targets for a number of days", () => {
    const targets = { nutrients: { vitamin_c_mg: 100, fiber_g: 30 } };
    expect(nutrientCoverage({ vitamin_c_mg: 50, fiber_g: 30 }, targets)).toEqual({
      vitamin_c_mg: 0.5,
      fiber_g: 1,
    });
    expect(nutrientCoverage({ vitamin_c_mg: 350, fiber_g: 0 }, targets, 7)).toEqual({
      vitamin_c_mg: 0.5,
      fiber_g: 0,
    });
  });
});
