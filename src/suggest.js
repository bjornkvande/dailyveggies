// Suggestions: a handful of items to eat today, and what to eat more of.

import { isCommonIn, isLocalNow } from "./season.js";

// Nutrients where vegetables, fruit, berries and nuts are an important
// source. The app does not nag about calcium or selenium, which mostly come
// from other foods.
export const PRODUCE_NUTRIENTS = [
  "fiber_g",
  "vitamin_c_mg",
  "folate_ug",
  "vitamin_a_ug",
  "potassium_mg",
  "magnesium_mg",
  "vitamin_e_mg",
  "vitamin_b6_mg",
  "iron_mg",
];

// Three vegetables, two fruit or berries and nuts: six items, in the middle
// of the 5–8 a day the app aims for.
const PICK_SLOTS = ["vegetable", "vegetable", "vegetable", "fruitBerry", "fruitBerry", "nut"];

function slotOf(item) {
  if (item.type === "vegetable") return "vegetable";
  if (item.type === "nut") return "nut";
  return "fruitBerry";
}

// Share of the daily target one portion gives, capped at a whole day.
export function portionShare(item, key, targets) {
  const amount = ((item[key] ?? 0) * item.portion_g) / 100;
  return Math.min(1, amount / targets.nutrients[key]);
}

// A small stable number per item and day, so the picks vary from day to day
// without changing while the day goes on.
function dailyJitter(id, day) {
  let hash = 0;
  for (const char of id + day) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return (Math.abs(hash) % 1000) / 1000;
}

export function candidatesFor(items, region, month) {
  return items.filter((item) => item.countsAs5ADay && isLocalNow(item, region, month));
}

// recent: the summed portions per item over the last days (today left out,
// so the picks stay put while the day is logged), and their nutrient
// coverage.
export function picksForDay(candidates, targets, { coverage, recentPortions, day }) {
  const weights = Object.fromEntries(
    PRODUCE_NUTRIENTS.map((key) => [key, 0.3 + Math.max(0, 1 - (coverage[key] ?? 0))]),
  );
  const picks = [];
  for (const slot of PICK_SLOTS) {
    let best = null;
    let bestScore = -Infinity;
    for (const item of candidates) {
      if (slotOf(item) !== slot || picks.includes(item)) continue;
      const nutrition = PRODUCE_NUTRIENTS.reduce(
        (sum, key) => sum + weights[key] * portionShare(item, key, targets),
        0,
      );
      // Rotate what is suggested: things eaten lately score lower
      const recent = recentPortions[item.id] ?? 0;
      const score = nutrition - 0.25 * recent + 0.35 * dailyJitter(item.id, day);
      if (score > bestScore) {
        best = item;
        bestScore = score;
      }
    }
    if (best == null) continue;
    picks.push(best);
    for (const key of PRODUCE_NUTRIENTS) {
      weights[key] *= 1 - portionShare(best, key, targets);
    }
  }
  return picks;
}

// The nutrients with the lowest coverage (below the target), each with the
// items that give the most of it per portion.
export function eatMoreOf(candidates, targets, coverage, { count = 3, itemsEach = 4 } = {}) {
  return PRODUCE_NUTRIENTS.filter((key) => coverage[key] < 1)
    .sort((a, b) => coverage[a] - coverage[b])
    .slice(0, count)
    .map((key) => ({
      key,
      coverage: coverage[key],
      items: [...candidates]
        .sort((a, b) => portionShare(b, key, targets) - portionShare(a, key, targets))
        .slice(0, itemsEach),
    }));
}

// The nutrients one portion gives the most of, as shares of the daily need,
// leaving out those below a tenth of a day: what the item is "rich in".
export function richIn(item, targets, count = 2) {
  return Object.keys(targets.nutrients)
    .filter((key) => portionShare(item, key, targets) >= 0.1)
    .sort((a, b) => portionShare(item, b, targets) - portionShare(item, a, targets))
    .slice(0, count);
}

// Everyday items most people eat, in the order they fill a new grid.
const STAPLES = [
  "apple",
  "banana",
  "carrot",
  "tomato",
  "cucumber",
  "orange",
  "blueberry",
  "broccoli",
  "red-pepper",
  "grapes",
  "walnuts",
  "spinach",
  "clementine",
  "pear",
  "strawberry",
  "almonds",
  "kale",
  "peas",
  "avocado",
  "lingonberry",
  "cloudberry",
  "mango",
  "chickpeas",
  "sweet-potato",
];

// The ids for a new grid: staples that are commonly eaten where you live.
export function defaultGrid(items, region, size = 12) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return STAPLES.filter((id) => byId.has(id) && isCommonIn(byId.get(id), region)).slice(0, size);
}
