import { describe, expect, it } from "vite-plus/test";
import { addNamed, idFromName, moveItem } from "./list";

describe("moveItem", () => {
  const items = ["a", "b", "c"];

  it("swaps an item with its neighbour", () => {
    expect(moveItem(items, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(items, 2, -1)).toEqual(["a", "c", "b"]);
    expect(items).toEqual(["a", "b", "c"]);
  });

  it("returns the same list when the item is already at that end", () => {
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 2, 1)).toBe(items);
  });
});

describe("idFromName", () => {
  it("makes a lower-case id with dashes and without accents", () => {
    expect(idFromName("Fridge")).toBe("fridge");
    expect(idFromName("  Fruit & veg ")).toBe("fruit-veg");
    expect(idFromName("Crème fraîche")).toBe("creme-fraiche");
  });

  it("adds a number when the id is taken", () => {
    expect(idFromName("Fridge", ["fridge"])).toBe("fridge-2");
    expect(idFromName("Fridge", ["fridge", "fridge-2"])).toBe("fridge-3");
  });

  it("falls back to a fixed id for names without letters or digits", () => {
    expect(idFromName("&")).toBe("item");
  });
});

describe("addNamed", () => {
  const fridge = { id: "fridge", name: "Fridge" };
  const bakery = { id: "bakery", name: "Bakery" };

  it("adds an item at the end with an id from its name", () => {
    expect(addNamed([fridge, bakery], " Frozen food ")).toEqual({
      items: [fridge, bakery, { id: "frozen-food", name: "Frozen food" }],
      id: "frozen-food",
    });
  });

  it("keeps ids unique", () => {
    const renamed = { id: "frozen", name: "Freezer" };
    expect(addNamed([renamed], "Frozen").id).toBe("frozen-2");
  });

  it("reuses an item with the same name in any case", () => {
    const items = [fridge, bakery];
    expect(addNamed(items, "BAKERY ")).toEqual({ items, id: "bakery" });
  });
});
