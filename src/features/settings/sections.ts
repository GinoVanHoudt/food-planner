import { doc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { addNamed, type NamedItem } from "../../lib/list";
import { liveDocument, useLive } from "../../lib/live";
import { persist } from "../../lib/persist";

export type Section = NamedItem;

export const NEW_SECTION_PLACEHOLDER = "New section, e.g. Spices";

/** Used until the sections are first edited. Ids are made from the names (`idFromName`). */
const DEFAULT_SECTIONS: Section[] = [
  { id: "fruit-veg", name: "Fruit & veg" },
  { id: "bread-bakery", name: "Bread & bakery" },
  { id: "meat-fish", name: "Meat & fish" },
  { id: "dairy-eggs", name: "Dairy & eggs" },
  { id: "pantry", name: "Pantry" },
  { id: "frozen", name: "Frozen" },
  { id: "drinks", name: "Drinks" },
  { id: "household", name: "Household" },
];

const sectionsRef = () => doc(db, "settings", "sections");
const sectionsStore = liveDocument<{ sections: Section[] }>(sectionsRef);

/**
 * Store sections in walking order. Falls back to defaults until they are first edited, so wait for
 * `loading` before showing or saving them: the defaults also stand in while the saved ones load.
 */
export function useSections(): { sections: Section[]; loading: boolean } {
  const { data, loading } = useLive(sectionsStore);
  return { sections: data?.sections ?? DEFAULT_SECTIONS, loading };
}

export function saveSections(sections: Section[]) {
  persist(setDoc(sectionsRef(), { sections }), "Saving sections");
}

/**
 * Adds a section called `name` at the end of the walking order and returns its id. A section with
 * that name already there is reused.
 */
export function addSection(sections: Section[], name: string): string {
  const added = addNamed(sections, name);
  if (added.items !== sections) saveSections(added.items);
  return added.id;
}
