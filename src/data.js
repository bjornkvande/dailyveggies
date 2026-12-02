// Turns data/produce.csv into item objects the app works with.

export const TYPES = ["vegetable", "fruit", "berry", "nut"];

export const TYPE_LABELS = {
  vegetable: "Vegetables",
  fruit: "Fruit",
  berry: "Berries",
  nut: "Nuts & seeds",
};

export const REGIONS = {
  sc: "Scandinavia",
  eu: "Europe",
  na: "North America",
  la: "Latin America",
  af: "Africa",
  me: "Middle East",
  as: "Asia",
  oc: "Australia & New Zealand",
};

// The nutrients the app shows, in display order. `key` is the CSV column.
export const NUTRIENTS = [
  { key: "fiber_g", label: "Fibre", unit: "g", group: "basics" },
  { key: "protein_g", label: "Protein", unit: "g", group: "basics" },
  { key: "carbs_g", label: "Carbohydrate", unit: "g", group: "basics" },
  { key: "sugar_g", label: "Sugars", unit: "g", group: "basics" },
  { key: "fat_g", label: "Fat", unit: "g", group: "basics" },
  { key: "vitamin_a_ug", label: "Vitamin A", unit: "µg", group: "vitamins" },
  { key: "vitamin_c_mg", label: "Vitamin C", unit: "mg", group: "vitamins" },
  { key: "vitamin_e_mg", label: "Vitamin E", unit: "mg", group: "vitamins" },
  { key: "thiamin_mg", label: "Thiamin (B1)", unit: "mg", group: "vitamins" },
  { key: "riboflavin_mg", label: "Riboflavin (B2)", unit: "mg", group: "vitamins" },
  { key: "niacin_mg", label: "Niacin (B3)", unit: "mg", group: "vitamins" },
  { key: "vitamin_b6_mg", label: "Vitamin B6", unit: "mg", group: "vitamins" },
  { key: "folate_ug", label: "Folate (B9)", unit: "µg", group: "vitamins" },
  { key: "calcium_mg", label: "Calcium", unit: "mg", group: "minerals" },
  { key: "iron_mg", label: "Iron", unit: "mg", group: "minerals" },
  { key: "magnesium_mg", label: "Magnesium", unit: "mg", group: "minerals" },
  { key: "potassium_mg", label: "Potassium", unit: "mg", group: "minerals" },
  { key: "zinc_mg", label: "Zinc", unit: "mg", group: "minerals" },
  { key: "phosphorus_mg", label: "Phosphorus", unit: "mg", group: "minerals" },
  { key: "selenium_ug", label: "Selenium", unit: "µg", group: "minerals" },
];

const TEXT_COLUMNS = new Set([
  "id",
  "type",
  "regions",
  "season",
  "counts_as_5_a_day",
  "portion_en",
  "source_food_id",
  "source_name",
]);

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function parseItems(csvText) {
  const [header, ...rows] = parseCsv(csvText);
  return rows.map((cells) => {
    const item = { names: {} };
    header.forEach((column, index) => {
      const value = cells[index] ?? "";
      if (column.startsWith("name_")) {
        // name_en, name_nb, ... – adding a column adds a language
        item.names[column.slice(5)] = value;
      } else if (TEXT_COLUMNS.has(column)) {
        item[column] = value;
      } else {
        item[column] = value === "" ? null : Number(value);
      }
    });
    item.regions = item.regions.split(" ");
    item.countsAs5ADay = item.counts_as_5_a_day !== "no";
    delete item.counts_as_5_a_day;
    return item;
  });
}

export function itemName(item, language) {
  return item.names[language] || item.names.en;
}

// The languages item names can be shown in, from the name_xx columns.
export function nameLanguages(items) {
  return Object.keys(items[0]?.names ?? { en: "" });
}
