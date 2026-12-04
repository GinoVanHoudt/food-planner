/**
 * Test data for `rename-section-ids.ts` in the emulator: store sections as they were before the
 * catch-all section was dropped (old default ids, `other` renamed Fridge, a random-id section) and
 * an ingredient and shopping item in `other`. Run after `vp run seed`:
 *
 *   vpx scripts/seed-legacy-sections.ts
 */
import { EMULATOR_PROJECT, firestore } from "./firestore-rest.ts";

const db = firestore({ project: EMULATOR_PROJECT, emulator: true, token: "owner" });

await db.set("settings/sections", {
  sections: [
    { id: "produce", name: "Fruit & veg" },
    { id: "a1b2c3d4", name: "Spices" },
    { id: "pantry", name: "Pantry" },
    { id: "other", name: "Fridge" },
  ],
});
await db.set("ingredients/milk", { name: "milk", sectionId: "other" });
await db.set("ingredients/cumin", { name: "cumin", sectionId: "a1b2c3d4" });
await db.set("ingredients/onion", { name: "onion", sectionId: "produce" });
await db.set("shoppingItems/legacy-milk", {
  name: "milk",
  amounts: [{ quantity: 1, unit: "l" }],
  sectionId: "other",
  sources: [],
  checked: false,
  manual: true,
});

console.log("Seeded old-style sections: other (Fridge), produce, pantry and a random-id section.");
