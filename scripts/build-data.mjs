// Builds data/produce.csv from Matvaretabellen (https://www.matvaretabellen.no),
// the Norwegian Food Composition Table, and the hand-written list in items.mjs.
// All nutrient values are per 100 g edible part.
//
//   npm run data            uses the cached download if there is one
//   npm run data -- --fresh downloads Matvaretabellen again

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { items } from "./items.mjs";

const cacheDir = new URL("./.cache/", import.meta.url);
const outFile = new URL("../data/produce.csv", import.meta.url);
const fresh = process.argv.includes("--fresh");

// Column name in the CSV -> Matvaretabellen nutrientId. Vitamin A is in
// retinol equivalents (RE), the unit the Nordic recommendations use.
const nutrientColumns = {
  protein_g: "Protein",
  carbs_g: "Karbo",
  sugar_g: "Mono+Di",
  fat_g: "Fett",
  fiber_g: "Fiber",
  calcium_mg: "Ca",
  iron_mg: "Fe",
  magnesium_mg: "Mg",
  potassium_mg: "K",
  zinc_mg: "Zn",
  phosphorus_mg: "P",
  selenium_ug: "Se",
  vitamin_a_ug: "Vit A RE",
  vitamin_c_mg: "Vit C",
  vitamin_e_mg: "Vit E",
  thiamin_mg: "Vit B1",
  riboflavin_mg: "Vit B2",
  niacin_mg: "Niacin",
  vitamin_b6_mg: "Vit B6",
  folate_ug: "Folat",
};

async function loadFoods() {
  const file = new URL("foods-en.json", cacheDir);
  if (fresh || !existsSync(file)) {
    await mkdir(cacheDir, { recursive: true });
    const response = await fetch("https://www.matvaretabellen.no/api/en/foods.json");
    if (!response.ok) throw new Error(`Matvaretabellen answered ${response.status}`);
    await writeFile(file, await response.text());
  }
  const { foods } = JSON.parse(await readFile(file, "utf8"));
  return new Map(foods.map((food) => [food.foodId, food]));
}

function csvValue(value) {
  if (value == null) return "";
  const text = String(value);
  if (!/[",\n]/.test(text)) return text;
  return `"${text.replaceAll('"', '""')}"`;
}

const foods = await loadFoods();
const header = [
  "id",
  "name_en",
  "name_nb",
  "type",
  "regions",
  "season",
  "counts_as_5_a_day",
  "portion_g",
  "portion_en",
  "kcal",
  ...Object.keys(nutrientColumns),
  "source_food_id",
  "source_name",
];

const rows = items.map((item) => {
  const food = foods.get(item.foodId);
  if (food == null) throw new Error(`No food ${item.foodId} (${item.id}) in Matvaretabellen`);
  const constituents = new Map(food.constituents.map((c) => [c.nutrientId, c.quantity]));
  const [portionGrams, portionText] = item.portion;
  return [
    item.id,
    item.en,
    item.nb,
    item.type,
    item.regions,
    item.season,
    item.counts === false ? "no" : "yes",
    portionGrams,
    portionText,
    food.calories?.quantity,
    // A missing quantity means Matvaretabellen has no analysis for it: the
    // cell stays empty rather than pretending it is zero.
    ...Object.values(nutrientColumns).map((id) => constituents.get(id)),
    item.foodId,
    food.foodName,
  ];
});

const ids = new Set(items.map((item) => item.id));
if (ids.size !== items.length) throw new Error("Duplicate item id in items.mjs");

await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(
  outFile,
  [header, ...rows].map((row) => row.map(csvValue).join(",")).join("\n") + "\n",
);
console.log(`Wrote ${rows.length} items to data/produce.csv`);
