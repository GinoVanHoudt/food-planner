import { groupInOrder } from "../../lib/group";
import type { Section } from "../settings/sections";

/** The group of items without a store section (or with a deleted one). It comes first. */
export const NO_SECTION: Section = { id: "", name: "No section" };

/** `sectionId` if that store section exists, otherwise null. */
export function existingSection(
  sectionId: string | null | undefined,
  sections: Section[],
): string | null {
  return sectionId && sections.some((section) => section.id === sectionId) ? sectionId : null;
}

/** The items by store section in walking order, after the ones without a section. */
export function groupBySection<T extends { sectionId: string | null }>(
  items: T[],
  sections: Section[],
) {
  return groupInOrder(items, [NO_SECTION, ...sections], (item) => item.sectionId, NO_SECTION.id);
}
