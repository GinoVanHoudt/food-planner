import { describe, expect, it } from "vite-plus/test";
import { existingSection, groupBySection, NO_SECTION } from "./sectionGroups";

const fridge = { id: "fridge", name: "Fridge" };
const bakery = { id: "bakery", name: "Bakery" };
const sections = [fridge, bakery];

describe("existingSection", () => {
  it("keeps a section that exists", () => {
    expect(existingSection("bakery", sections)).toBe("bakery");
  });

  it("is null without a section or for a deleted one", () => {
    expect(existingSection(undefined, sections)).toBeNull();
    expect(existingSection(null, sections)).toBeNull();
    expect(existingSection("", sections)).toBeNull();
    expect(existingSection("other", sections)).toBeNull();
  });
});

describe("groupBySection", () => {
  it("puts items without a section or with a deleted one first, then follows the walking order", () => {
    const items = [
      { name: "bread", sectionId: "bakery" },
      { name: "milk", sectionId: "fridge" },
      { name: "salt", sectionId: null },
      { name: "rice", sectionId: "other" },
    ];

    expect(groupBySection(items, sections)).toEqual([
      { group: NO_SECTION, items: [items[2], items[3]] },
      { group: fridge, items: [items[1]] },
      { group: bakery, items: [items[0]] },
    ]);
  });

  it("leaves the group without a section out when every item has one", () => {
    const items = [{ name: "milk", sectionId: "fridge" }];
    expect(groupBySection(items, sections)).toEqual([{ group: fridge, items }]);
  });
});
