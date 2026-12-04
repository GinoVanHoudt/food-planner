import { collection, doc, setDoc, writeBatch } from "firebase/firestore";
import { useMemo } from "react";
import { db } from "../../lib/firebase";
import { liveCollection, useLive } from "../../lib/live";
import { persist } from "../../lib/persist";
import { cleanName, ingredientKey } from "../../lib/units";
import { OTHER_SECTION_ID } from "../settings/sections";
import { catalogLookup, unknownIngredients } from "./lookup";

/**
 * Every ingredient name used so far, with the store section it was last put in and whether it is
 * always at home.
 */
export interface CatalogEntry {
  id: string;
  name: string;
  sectionId?: string;
  /** Always at home, like salt or olive oil: never put on a generated list. */
  always?: boolean;
}

const catalogRef = () => collection(db, "ingredients");
const catalogStore = liveCollection<CatalogEntry>(catalogRef);

export function useCatalog() {
  const { data, loading } = useLive(catalogStore);
  return useMemo(
    () => ({
      ...catalogLookup(data, OTHER_SECTION_ID),
      loading,
    }),
    [data, loading],
  );
}

/** Adds names that are not in the catalog yet (in section "Other"). */
export function rememberIngredients(names: string[], isKnown: (name: string) => boolean) {
  const unknown = unknownIngredients(names, isKnown);
  if (unknown.size === 0) return;
  const batch = writeBatch(db);
  for (const [key, name] of unknown) {
    batch.set(doc(catalogRef(), key), { name, sectionId: OTHER_SECTION_ID }, { merge: true });
  }
  persist(batch.commit(), "Saving ingredients");
}

export function setIngredientSection(name: string, sectionId: string) {
  persist(
    setDoc(
      doc(catalogRef(), ingredientKey(name)),
      { name: cleanName(name), sectionId },
      { merge: true },
    ),
    "Saving section",
  );
}

/** Remembers whether an ingredient is always at home, so new lists leave it out. */
export function setAlwaysAtHome(name: string, always: boolean) {
  persist(
    setDoc(
      doc(catalogRef(), ingredientKey(name)),
      { name: cleanName(name), always },
      { merge: true },
    ),
    "Saving ingredient",
  );
}
