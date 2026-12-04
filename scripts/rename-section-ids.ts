/**
 * One-off cleanup after the fixed catch-all section ("other") was dropped from the app:
 *
 * - every store section gets an id made from its current name (`idFromName`), so "other", which
 *   was renamed to Fridge, becomes "fridge",
 * - catalog ingredients and shopping items in a renamed section are moved to its new id.
 *
 * It only prints what it would do, unless `--apply` is given:
 *
 *   vpx scripts/rename-section-ids.ts --emulator [--apply]
 *   FIRESTORE_TOKEN=$(gcloud auth print-access-token) \
 *     vpx scripts/rename-section-ids.ts --project <project-id> [--apply]
 *
 * For a real project, the token must belong to an account with access to the project's Firestore
 * (e.g. its owner), which bypasses the security rules.
 */
import { idFromName, type NamedItem } from "../src/lib/list.ts";
import { EMULATOR_PROJECT, firestore } from "./firestore-rest.ts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const emulator = args.includes("--emulator");
const projectIndex = args.indexOf("--project");
const project = emulator ? EMULATOR_PROJECT : args[projectIndex + 1];
const token = emulator ? "owner" : process.env.FIRESTORE_TOKEN;

if (!emulator && (projectIndex === -1 || !project || !token)) {
  console.error(
    "Usage: FIRESTORE_TOKEN=$(gcloud auth print-access-token) vpx scripts/rename-section-ids.ts --project <project-id> [--apply]\n" +
      "   or: vpx scripts/rename-section-ids.ts --emulator [--apply]",
  );
  process.exit(1);
}

const db = firestore({ project, emulator, token: token! });

/** Logs a change and makes it only with `--apply`. */
async function change(description: string, write: () => Promise<void>) {
  console.log(`${apply ? "" : "[dry run] "}${description}`);
  if (apply) await write();
}

/** The sections the app used before they were first edited, with their old ids. */
const OLD_DEFAULT_SECTIONS: NamedItem[] = [
  { id: "produce", name: "Fruit & veg" },
  { id: "bakery", name: "Bread & bakery" },
  { id: "meat", name: "Meat & fish" },
  { id: "dairy", name: "Dairy & eggs" },
  { id: "pantry", name: "Pantry" },
  { id: "frozen", name: "Frozen" },
  { id: "drinks", name: "Drinks" },
  { id: "household", name: "Household" },
  { id: "other", name: "Other" },
];

const saved = (await db.list("settings")).find((doc) => doc.id === "sections")?.data.sections as
  | NamedItem[]
  | undefined;
if (!saved) console.log("There is no settings/sections yet: renaming the old default sections.");

// 1. Work out the new ids, in walking order so the first of two equal names keeps the plain id.
const renamed = new Map<string, string>();
const sections: NamedItem[] = [];
for (const section of saved ?? OLD_DEFAULT_SECTIONS) {
  const id = idFromName(
    section.name,
    sections.map((other) => other.id),
  );
  sections.push({ id, name: section.name });
  if (id !== section.id) renamed.set(section.id, id);
  console.log(
    `Section "${section.name}": ${id === section.id ? `${id} (unchanged)` : `${section.id} → ${id}`}`,
  );
}
if (renamed.size === 0) {
  console.log("Every section id already matches its name: nothing to do.");
  process.exit(0);
}
// A new id that is also a renamed old id would make a second run (after a failure) move things twice.
const chained = [...renamed.values()].filter((id) => renamed.has(id));
if (chained.length > 0) {
  console.error(
    `Stopped: ${chained.join(", ")} is both a new and a renamed old id. Rename those sections in Settings first.`,
  );
  process.exit(1);
}

// 2. Move what points to a renamed section first, so running it again after a failure still works.
for (const collection of ["ingredients", "shoppingItems"]) {
  for (const doc of await db.list(collection)) {
    const from = doc.data.sectionId;
    const to = typeof from === "string" ? renamed.get(from) : undefined;
    if (!to) continue;
    await change(`${collection}/${doc.id}: sectionId ${String(from)} → ${to}`, () =>
      db.set(`${collection}/${doc.id}`, { sectionId: to }, ["sectionId"]),
    );
  }
}

// 3. Save the sections with their new ids.
await change(`settings/sections: ${sections.map((section) => section.id).join(", ")}`, () =>
  db.set("settings/sections", { sections }, ["sections"]),
);

console.log(apply ? "Done." : "Dry run: nothing was changed. Run again with --apply to apply it.");
