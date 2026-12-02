// Sums up what has been eaten. The log is { "2026-12-02": { carrot: 1.5 } }:
// portions per item per day.

import { NUTRIENTS } from "./data.js";

export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function summarizeDay(day, itemsById) {
  const summary = {
    vegetablesG: 0,
    fruitBerriesG: 0,
    nutsG: 0,
    // grams that count towards "5 a day" (vegetables, fruit and berries,
    // without potatoes and other starchy staples)
    produceG: 0,
    kcal: 0,
    itemIds: [],
    nutrients: Object.fromEntries(NUTRIENTS.map(({ key }) => [key, 0])),
  };
  for (const [id, portions] of Object.entries(day ?? {})) {
    const item = itemsById.get(id);
    if (item == null || portions <= 0) continue;
    const grams = portions * item.portion_g;
    summary.itemIds.push(id);
    summary.kcal += (item.kcal ?? 0) * (grams / 100);
    for (const { key } of NUTRIENTS) {
      summary.nutrients[key] += (item[key] ?? 0) * (grams / 100);
    }
    if (item.type === "nut") {
      summary.nutsG += grams;
      continue;
    }
    if (!item.countsAs5ADay) continue;
    if (item.type === "vegetable") summary.vegetablesG += grams;
    else summary.fruitBerriesG += grams;
    summary.produceG += grams;
  }
  return summary;
}

// The different items that count as variety: vegetables, fruit and berries
// that count towards "5 a day".
export function varietyCount(summary, itemsById) {
  return summary.itemIds.filter((id) => {
    const item = itemsById.get(id);
    return item.type !== "nut" && item.countsAs5ADay;
  }).length;
}

// The items that count towards the goal for the day: all but potatoes and
// other starchy staples.
export function eatenCount(summary, itemsById) {
  return summary.itemIds.filter((id) => itemsById.get(id).countsAs5ADay).length;
}

// The seven days up to and including `endDate`, oldest first.
export function summarizeWeek(log, endDate, itemsById) {
  const days = [];
  for (let offset = -6; offset <= 0; offset++) {
    const date = addDays(endDate, offset);
    const summary = summarizeDay(log[dateKey(date)], itemsById);
    days.push({ date, ...summary, variety: varietyCount(summary, itemsById) });
  }
  const totals = summarizeDay(mergeDays(days.map((day) => log[dateKey(day.date)])), itemsById);
  return { days, totals, variety: varietyCount(totals, itemsById) };
}

function mergeDays(days) {
  const merged = {};
  for (const day of days) {
    for (const [id, portions] of Object.entries(day ?? {})) {
      merged[id] = (merged[id] ?? 0) + portions;
    }
  }
  return merged;
}

// How much of the target each nutrient got, 0.5 meaning half.
export function nutrientCoverage(nutrients, targets, days = 1) {
  const coverage = {};
  for (const [key, target] of Object.entries(targets.nutrients)) {
    coverage[key] = nutrients[key] / (target * days);
  }
  return coverage;
}
