import { describe, expect, it } from "vite-plus/test";
import { groupInOrder } from "./group";

const fridge = { id: "fridge", name: "Fridge" };
const freezer = { id: "freezer", name: "Freezer" };
const other = { id: "other", name: "Other" };

describe("groupInOrder", () => {
  it("groups in the given order, with missing or unknown groups in the fallback and empty ones left out", () => {
    const groups = [fridge, freezer, other];
    const items: { name: string; at: string | null }[] = [
      { name: "Peas", at: "freezer" },
      { name: "Milk", at: "fridge" },
      { name: "Rice", at: "deleted" },
      { name: "Ice", at: "freezer" },
      { name: "Salt", at: null },
    ];

    expect(groupInOrder(items, groups, (item) => item.at, "other")).toEqual([
      { group: groups[0], items: [items[1]] },
      { group: groups[1], items: [items[0], items[3]] },
      { group: groups[2], items: [items[2], items[4]] },
    ]);
  });

  it("drops items whose fallback group is missing too", () => {
    const items = [{ name: "Rice", at: "deleted" }];
    expect(groupInOrder(items, [fridge], (item) => item.at, "other")).toEqual([]);
  });
});
