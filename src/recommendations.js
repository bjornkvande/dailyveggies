// Daily targets for a profile, from the Nordic Nutrition Recommendations
// 2023 (NNR2023, the basis for the Norwegian advice from Helsedirektoratet).
// Tables 12–15 give recommended or adequate intakes by sex and age; energy
// is estimated the way NNR2023 does it, with the Henry (2005) equations and
// a physical activity level (PAL) of 1.6.

export const DEFAULT_PROFILE = {
  sex: "male",
  age: 40,
  weightKg: 80,
  heightCm: 180,
  region: "sc",
  language: "en",
};

export const MIN_AGE = 18;

const PAL = 1.6;
const KCAL_PER_MJ = 239;

// Henry (2005) basal metabolic rate in MJ/day: [weight factor, height factor
// in metres, constant], by sex and the age the band starts at.
const HENRY = {
  male: [
    [18, 0.06, 1.31, 0.473],
    [30, 0.0476, 2.26, -0.574],
    [60, 0.0478, 2.26, -1.07],
  ],
  female: [
    [18, 0.0433, 2.57, -1.18],
    [30, 0.0342, 2.1, -0.0486],
    [60, 0.0356, 1.76, 0.0448],
  ],
};

// NNR2023 Tables 12–15 for adults, by the age a band starts at (18–24,
// 25–50, 51–70, >70). Vitamin A in retinol equivalents. Thiamin and niacin
// are given per MJ of energy and are calculated from the energy need below.
const NNR_ADULTS = {
  female: {
    18: {
      vitamin_a_ug: 700,
      vitamin_c_mg: 95,
      vitamin_e_mg: 10,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.6,
      folate_ug: 330,
      calcium_mg: 1000,
      iron_mg: 15,
      zinc_mg: 9.7,
      phosphorus_mg: 550,
      potassium_mg: 3500,
      magnesium_mg: 300,
      selenium_ug: 75,
    },
    25: {
      vitamin_a_ug: 700,
      vitamin_c_mg: 95,
      vitamin_e_mg: 10,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.6,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 15,
      zinc_mg: 9.7,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 300,
      selenium_ug: 75,
    },
    51: {
      vitamin_a_ug: 700,
      vitamin_c_mg: 95,
      vitamin_e_mg: 9,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.6,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 8,
      zinc_mg: 9.5,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 300,
      selenium_ug: 75,
    },
    71: {
      vitamin_a_ug: 650,
      vitamin_c_mg: 95,
      vitamin_e_mg: 9,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.6,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 7,
      zinc_mg: 9.3,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 300,
      selenium_ug: 75,
    },
  },
  male: {
    18: {
      vitamin_a_ug: 800,
      vitamin_c_mg: 110,
      vitamin_e_mg: 11,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.8,
      folate_ug: 330,
      calcium_mg: 1000,
      iron_mg: 9,
      zinc_mg: 12.7,
      phosphorus_mg: 550,
      potassium_mg: 3500,
      magnesium_mg: 350,
      selenium_ug: 90,
    },
    25: {
      vitamin_a_ug: 800,
      vitamin_c_mg: 110,
      vitamin_e_mg: 11,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.8,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 9,
      zinc_mg: 12.7,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 350,
      selenium_ug: 90,
    },
    51: {
      vitamin_a_ug: 800,
      vitamin_c_mg: 110,
      vitamin_e_mg: 11,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.8,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 9,
      zinc_mg: 12.4,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 350,
      selenium_ug: 90,
    },
    71: {
      vitamin_a_ug: 750,
      vitamin_c_mg: 110,
      vitamin_e_mg: 11,
      riboflavin_mg: 1.6,
      vitamin_b6_mg: 1.7,
      folate_ug: 330,
      calcium_mg: 950,
      iron_mg: 9,
      zinc_mg: 12.1,
      phosphorus_mg: 520,
      potassium_mg: 3500,
      magnesium_mg: 350,
      selenium_ug: 90,
    },
  },
};

// The reference energy need of an adult woman in NNR2023 (PAL 1.6). The
// food targets below are the NNR minimums at this energy need.
const REFERENCE_MJ = 9;

function round(value, step) {
  return Math.round(value / step) * step;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function energyNeedMJ(profile) {
  const bands = HENRY[profile.sex];
  const [, weight, height, constant] = bands.findLast(([from]) => profile.age >= from) ?? bands[0];
  const bmr = weight * profile.weightKg + height * (profile.heightCm / 100) + constant;
  return bmr * PAL;
}

export function dailyTargets(profile) {
  const mj = energyNeedMJ(profile);
  const bands = NNR_ADULTS[profile.sex];
  const from = Object.keys(bands)
    .map(Number)
    .findLast((start) => profile.age >= start);
  const nnr = bands[from ?? 18];

  // NNR2023: eat 500–800 g vegetables, fruit and berries a day (at least half
  // vegetables) and 20–30 g nuts and seeds. A bigger energy need means a
  // bigger share of the range, so the targets scale with energy within it.
  const scale = mj / REFERENCE_MJ;
  const produceG = clamp(round(500 * scale, 50), 500, 800);
  return {
    energyKcal: round(mj * KCAL_PER_MJ, 10),
    produceG,
    vegetablesG: produceG / 2,
    fruitBerriesG: produceG / 2,
    nutsG: clamp(round(20 * scale, 5), 20, 30),
    // Counted in items rather than grams: "5 om dagen", the Norwegian advice,
    // and one more when the energy need is big (servings average about 130 g)
    itemsPerDay: Math.max(5, Math.round(produceG / 130)),
    nutrients: {
      ...nnr,
      fiber_g: Math.round(3 * mj), // at least 3 g/MJ
      thiamin_mg: Math.round(0.1 * mj * 10) / 10,
      niacin_mg: Math.round(1.6 * mj),
    },
  };
}
