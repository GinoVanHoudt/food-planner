import { describe, expect, it } from "vite-plus/test";
import { ingredientKey } from "../../lib/units";
import type { CatalogEntry } from "./catalog";
import { catalogLookup, unknownIngredients } from "./lookup";

const entries: CatalogEntry[] = [
  { id: "red onion", name: "red onion", sectionId: "produce" },
  { id: "salt", name: "salt", sectionId: "spices", always: true },
  { id: "salt-pepper", name: "salt/pepper" },
  { id: "éclair", name: "éclair", sectionId: "bakery" },
  { id: "olive oil", name: "olive oil", always: true },
];
const catalog = catalogLookup(entries);

describe("catalogLookup", () => {
  it("finds ingredients whatever their case, spacing or slashes", () => {
    expect(catalog.sectionOf("  Red   Onion")).toBe("produce");
    expect(catalog.has("Salt/Pepper")).toBe(true);
    expect(catalog.isAlwaysAtHome("  SALT ")).toBe(true);
  });

  it("has no section or always for unknown ingredients and missing fields", () => {
    expect(catalog.sectionOf("lasagna")).toBeUndefined();
    expect(catalog.sectionOf("salt/pepper")).toBeUndefined();
    expect(catalog.isAlwaysAtHome("red onion")).toBe(false);
    expect(catalog.isAlwaysAtHome("lasagna")).toBe(false);
    expect(catalog.has("lasagna")).toBe(false);
  });

  it("lists the names alphabetically, ignoring accents", () => {
    expect(catalog.names).toEqual(["éclair", "olive oil", "red onion", "salt", "salt/pepper"]);
  });

  it("lists the names that are always at home alphabetically", () => {
    expect(catalog.alwaysAtHome).toEqual(["olive oil", "salt"]);
  });

  it("finds every name it lists", () => {
    for (const name of catalog.names) expect(catalog.has(name)).toBe(true);
    for (const entry of entries) expect(ingredientKey(entry.name)).toBe(entry.id);
  });
});

describe("unknownIngredients", () => {
  it("keeps new names once, cleaned and by key, without empty ones", () => {
    expect(
      unknownIngredients(["Red Onion", "Garlic", " garlic ", "  ", "Salt/Pepper"], catalog.has),
    ).toEqual(new Map([["garlic", "garlic"]]));
  });

  it("is empty when everything is known", () => {
    expect(unknownIngredients(["red onion", "OLIVE OIL"], catalog.has).size).toBe(0);
  });
});
