import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { itemName, nameLanguages, parseCsv, parseItems, REGIONS, TYPES } from "./data.js";

const csv = readFileSync(new URL("../data/produce.csv", import.meta.url), "utf8");

describe("data - the produce CSV", () => {
  it("should parse quoted cells with commas and quotes", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n1,2,3\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });

  it("should read every item with names, numbers and regions", () => {
    const items = parseItems(csv);
    const carrot = items.find((item) => item.id === "carrot");
    expect(items.length).toBeGreaterThan(100);
    expect(carrot.names).toEqual({ en: "Carrot", nb: "Gulrot" });
    expect(carrot.kcal).toBeTypeOf("number");
    expect(carrot.portion_g).toBe(80);
    expect(carrot.regions).toEqual(["all"]);
    expect(carrot.countsAs5ADay).toBe(true);
    expect(items.find((item) => item.id === "potato").countsAs5ADay).toBe(false);
    expect(nameLanguages(items)).toEqual(["en", "nb"]);
    expect(itemName(carrot, "nb")).toBe("Gulrot");
    expect(itemName(carrot, "de")).toBe("Carrot"); // falls back to English
  });

  it("should only have known types, regions and seasons, and a portion and energy for all", () => {
    for (const item of parseItems(csv)) {
      expect(TYPES).toContain(item.type);
      for (const region of item.regions) expect(["all", ...Object.keys(REGIONS)]).toContain(region);
      expect(item.season).toMatch(/^(all|\d{1,2}-\d{1,2})$/);
      expect(item.portion_g).toBeGreaterThan(0);
      expect(item.kcal).toBeTypeOf("number");
    }
  });
});
