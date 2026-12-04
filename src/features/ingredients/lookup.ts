import { compareNames } from "../../lib/sort";
import { cleanName, ingredientKey } from "../../lib/units";
import type { CatalogEntry } from "./catalog";

/**
 * Finds ingredients in the catalog by name, whatever their case or spacing. Unknown ingredients
 * are in the `fallbackSectionId` section and not always at home.
 */
export function catalogLookup(entries: CatalogEntry[], fallbackSectionId: string) {
  const byKey = new Map(entries.map((entry) => [entry.id, entry]));
  const find = (name: string) => byKey.get(ingredientKey(name));
  return {
    names: entries.map((entry) => entry.name).sort(compareNames),
    /** The names that are always at home, alphabetically. */
    alwaysAtHome: entries
      .filter((entry) => entry.always)
      .map((entry) => entry.name)
      .sort(compareNames),
    sectionOf: (name: string) => find(name)?.sectionId ?? fallbackSectionId,
    isAlwaysAtHome: (name: string) => Boolean(find(name)?.always),
    has: (name: string) => find(name) !== undefined,
  };
}

/** The names that are not in the catalog yet, cleaned and by key. Empty names are left out. */
export function unknownIngredients(
  names: string[],
  isKnown: (name: string) => boolean,
): Map<string, string> {
  return new Map(
    names
      .filter((name) => name.trim() && !isKnown(name))
      .map((name) => [ingredientKey(name), cleanName(name)]),
  );
}
