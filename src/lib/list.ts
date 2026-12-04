/** An entry of a user-edited list, like a store section. */
export interface NamedItem {
  id: string;
  name: string;
}

/** The list with the item at `index` swapped with its neighbour `offset` away; unchanged at an end. */
export function moveItem<T>(items: T[], index: number, offset: number): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/**
 * An id made from `name` (lower case, accents dropped, other characters as dashes), with a number
 * added when it is already `taken`.
 */
export function idFromName(name: string, taken: Iterable<string> = []): string {
  const base =
    name
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item";
  const used = new Set(taken);
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * The list with an item called `name` added at the end, and that item's id. When an item with that
 * name (in any case) is already there, the list is returned unchanged with the existing id.
 */
export function addNamed(items: NamedItem[], name: string): { items: NamedItem[]; id: string } {
  const trimmed = name.trim();
  const existing = items.find((item) => item.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) return { items, id: existing.id };
  const id = idFromName(
    trimmed,
    items.map((item) => item.id),
  );
  return { items: [...items, { id, name: trimmed }], id };
}
