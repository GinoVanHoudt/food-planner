/**
 * One-off cleanup after the inventory was removed from the app:
 *
 * - items that were "always at home" are marked `always` in the ingredient catalog,
 * - every `inventory` document and `settings/locations` are deleted,
 * - `locationId` and `meal` are removed from the catalog,
 * - `fromInventory`, `cooked` and `taken` are removed from planned meals (a meal that only had
 *   inventory meals is removed).
 *
 * It only prints what it would do, unless `--apply` is given:
 *
 *   vpx scripts/remove-inventory.ts --emulator [--apply]
 *   FIRESTORE_TOKEN=$(gcloud auth print-access-token) \
 *     vpx scripts/remove-inventory.ts --project <project-id> [--apply]
 *
 * For a real project, the token must belong to an account with access to the project's Firestore
 * (e.g. its owner), which bypasses the security rules.
 */
import { EMULATOR_PROJECT, firestore, type Fields } from "./firestore-rest.ts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const emulator = args.includes("--emulator");
const projectIndex = args.indexOf("--project");
const project = emulator ? EMULATOR_PROJECT : args[projectIndex + 1];
const token = emulator ? "owner" : process.env.FIRESTORE_TOKEN;

if (!emulator && (projectIndex === -1 || !project || !token)) {
  console.error(
    "Usage: FIRESTORE_TOKEN=$(gcloud auth print-access-token) vpx scripts/remove-inventory.ts --project <project-id> [--apply]\n" +
      "   or: vpx scripts/remove-inventory.ts --emulator [--apply]",
  );
  process.exit(1);
}

const db = firestore({ project, emulator, token: token! });
const MEALS = ["lunch", "dinner"];
const PLAN_FIELDS = ["fromInventory", "cooked", "taken"];

/** Logs a change and makes it only with `--apply`. */
async function change(description: string, write: () => Promise<void>) {
  console.log(`${apply ? "" : "[dry run] "}${description}`);
  if (apply) await write();
}

const inventory = await db.list("inventory");
const ingredients = new Map((await db.list("ingredients")).map((doc) => [doc.id, doc.data]));

// 1. Remember what is always at home in the catalog, and drop the inventory fields there.
const always = new Map(
  inventory.filter((item) => item.data.always === true).map((item) => [item.id, item.data.name]),
);
for (const id of new Set([...always.keys(), ...ingredients.keys()])) {
  const entry = ingredients.get(id);
  const mask = ["locationId", "meal"].filter((field) => entry && field in entry);
  const data: Fields = {};
  if (always.has(id)) {
    mask.push("always");
    data.always = true;
    if (!entry) {
      mask.push("name");
      data.name = always.get(id);
    }
  }
  if (mask.length === 0) continue;
  await change(`ingredients/${id}: set ${JSON.stringify(data)}, update ${mask.join(", ")}`, () =>
    db.set(`ingredients/${id}`, data, mask),
  );
}

// 2. Delete the inventory and its locations.
for (const item of inventory) {
  await change(`inventory/${item.id}: delete`, () => db.delete(`inventory/${item.id}`));
}
await change("settings/locations: delete", () => db.delete("settings/locations"));

// 3. Strip the inventory fields from planned meals.
for (const day of await db.list("plan")) {
  const mask: string[] = [];
  for (const meal of MEALS) {
    const slot = day.data[meal] as Fields | undefined;
    if (!slot) continue;
    const fields = PLAN_FIELDS.filter((field) => field in slot);
    if (fields.length === 0) continue;
    const recipes = (slot.recipes as unknown[] | undefined) ?? [];
    const note = typeof slot.note === "string" ? slot.note.trim() : "";
    if (recipes.length === 0 && !note) mask.push(meal);
    else mask.push(...fields.map((field) => `${meal}.${field}`));
  }
  if (mask.length === 0) continue;
  await change(`plan/${day.id}: remove ${mask.join(", ")}`, () =>
    db.set(`plan/${day.id}`, {}, mask),
  );
}

console.log(apply ? "Done." : "Dry run: nothing was changed. Run again with --apply to apply it.");
