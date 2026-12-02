import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, dailyTargets, energyNeedMJ } from "./recommendations.js";

describe("recommendations - daily targets", () => {
  it("should estimate the NNR2023 reference energy needs with Henry and PAL 1.6", () => {
    // NNR2023 reference adults (25–50 y) need about 11.3 MJ (male) and 9 MJ (female)
    expect(energyNeedMJ({ sex: "male", age: 40, weightKg: 74.8, heightCm: 180 })).toBeCloseTo(
      11.3,
      1,
    );
    expect(energyNeedMJ({ sex: "female", age: 40, weightKg: 64.1, heightCm: 167 })).toBeCloseTo(
      9.0,
      1,
    );
  });

  it("should give the default profile targets for a 40 year old, 80 kg, 180 cm man", () => {
    const targets = dailyTargets(DEFAULT_PROFILE);
    expect(targets.energyKcal).toBe(2790);
    expect(targets.produceG).toBe(650);
    expect(targets.vegetablesG).toBe(325);
    expect(targets.fruitBerriesG).toBe(325);
    expect(targets.nutsG).toBe(25);
    expect(targets.itemsPerDay).toBe(5); // "5 om dagen"
    expect(targets.nutrients.vitamin_c_mg).toBe(110);
    expect(targets.nutrients.iron_mg).toBe(9);
    expect(targets.nutrients.fiber_g).toBe(35);
    expect(targets.nutrients.thiamin_mg).toBe(1.2);
    expect(targets.nutrients.niacin_mg).toBe(19);
  });

  it("should keep food targets within the NNR2023 ranges of 500–800 g and 20–30 g", () => {
    const small = dailyTargets({ sex: "female", age: 80, weightKg: 45, heightCm: 150 });
    const large = dailyTargets({ sex: "male", age: 20, weightKg: 140, heightCm: 205 });
    expect(small.produceG).toBe(500);
    expect(small.nutsG).toBe(20);
    expect(large.produceG).toBe(800);
    expect(large.nutsG).toBe(30);
    expect(small.itemsPerDay).toBe(5);
    expect(large.itemsPerDay).toBe(6); // a big energy need, one more
  });

  it("should use the NNR2023 values for the age band and sex", () => {
    expect(
      dailyTargets({ sex: "female", age: 30, weightKg: 64, heightCm: 167 }).nutrients.iron_mg,
    ).toBe(15);
    expect(
      dailyTargets({ sex: "female", age: 60, weightKg: 64, heightCm: 167 }).nutrients.iron_mg,
    ).toBe(8);
    expect(
      dailyTargets({ sex: "female", age: 75, weightKg: 64, heightCm: 167 }).nutrients.vitamin_a_ug,
    ).toBe(650);
    expect(
      dailyTargets({ sex: "male", age: 20, weightKg: 75, heightCm: 181 }).nutrients.calcium_mg,
    ).toBe(1000);
    expect(
      dailyTargets({ sex: "male", age: 50, weightKg: 75, heightCm: 181 }).nutrients.calcium_mg,
    ).toBe(950);
  });
});
