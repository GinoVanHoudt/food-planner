import { addDays, formatNearDay, type DayKey } from "../../lib/dates";
import { addAmounts, cleanName, ingredientKey, scaleAmount, type Amount } from "../../lib/units";
import type { Recipe } from "../recipes/recipes";

export type Meal = "lunch" | "dinner";

export const MEALS: Meal[] = ["lunch", "dinner"];

export const MEAL_LABELS: Record<Meal, string> = { lunch: "Lunch", dinner: "Dinner" };

export interface PlannedRecipe {
  recipeId: string;
  servings: number;
}

export interface Slot {
  recipes: PlannedRecipe[];
  note: string;
}

/** One document per day, keyed by its DayKey. */
export interface DayPlan {
  id: DayKey;
  lunch?: Slot;
  dinner?: Slot;
}

export const EMPTY_SLOT: Slot = { recipes: [], note: "" };

export function isEmptySlot(slot: Slot | undefined): boolean {
  return !slot || (slot.recipes.length === 0 && !slot.note.trim());
}

/** How many meals on `keys` have something planned: recipes or a note. */
export function plannedCount(days: Map<DayKey, DayPlan>, keys: DayKey[]): number {
  return keys.flatMap((day) => MEALS.filter((meal) => !isEmptySlot(days.get(day)?.[meal]))).length;
}

/** The meal right before this one: lunch → previous day's dinner, dinner → same day's lunch. */
export function previousSlot(
  days: Map<DayKey, DayPlan>,
  day: DayKey,
  meal: Meal,
): Slot | undefined {
  return meal === "dinner" ? days.get(day)?.lunch : days.get(addDays(day, -1))?.dinner;
}

/**
 * The days each recipe (by id) is planned on from `today`, leaving out the meal `skip` that is
 * being edited.
 */
export function upcomingPlans(
  days: Map<DayKey, DayPlan>,
  today: DayKey,
  skip: { day: DayKey; meal: Meal },
): Map<string, DayKey[]> {
  const plans = new Map<string, DayKey[]>();
  for (const day of [...days.keys()].filter((day) => day >= today).sort()) {
    for (const meal of MEALS) {
      const slot = days.get(day)?.[meal];
      if (!slot || (day === skip.day && meal === skip.meal)) continue;
      for (const { recipeId } of slot.recipes) {
        const planned = plans.get(recipeId) ?? [];
        if (planned.at(-1) !== day) plans.set(recipeId, [...planned, day]);
      }
    }
  }
  return plans;
}

/** e.g. "Planned today, Fri" for days from `upcomingPlans`, or undefined if there are none. */
export function plannedLabel(days: DayKey[] | undefined, today: DayKey): string | undefined {
  return days?.length
    ? `Planned ${days.map((day) => formatNearDay(day, today)).join(", ")}`
    : undefined;
}

export function recipeNames(slot: Slot | undefined, recipes: Map<string, Recipe>): string[] {
  return (slot?.recipes ?? []).flatMap(({ recipeId }) => recipes.get(recipeId)?.name ?? []);
}

/** The note for eating the previous meal's leftovers: "Leftovers: chili + rice", or "Leftovers". */
export function leftoversNote(names: string[]): string {
  return names.length > 0 ? `Leftovers: ${names.join(" + ")}` : "Leftovers";
}

/** Whether a note, picked or typed, is about leftovers. */
export function isLeftoversNote(note: string): boolean {
  return note.trim().toLowerCase().startsWith("leftovers");
}

/** An ingredient that planned meals need, with its amounts added up per unit. */
export interface Need {
  name: string;
  amounts: Amount[];
  /** Names of the recipes that need it. */
  sources: string[];
}

/**
 * The ingredients of the recipes planned in `slots`, scaled to the planned servings and merged by
 * name (keyed by `ingredientKey`). Deleted recipes are skipped.
 */
export function collectNeeds(slots: Slot[], recipes: Map<string, Recipe>): Map<string, Need> {
  const groups = new Map<string, { name: string; amounts: Amount[]; sources: Set<string> }>();
  for (const slot of slots) {
    for (const { recipeId, servings } of slot.recipes) {
      const recipe = recipes.get(recipeId);
      if (!recipe) continue;
      const factor = servings / (recipe.servings || 1);
      for (const ingredient of recipe.ingredients) {
        const key = ingredientKey(ingredient.name);
        if (!key) continue;
        const group = groups.get(key) ?? {
          name: cleanName(ingredient.name),
          amounts: [],
          sources: new Set(),
        };
        group.amounts.push(scaleAmount(ingredient, factor));
        group.sources.add(cleanName(recipe.name));
        groups.set(key, group);
      }
    }
  }
  return new Map(
    [...groups].map(([key, group]) => [
      key,
      { name: group.name, amounts: addAmounts(group.amounts), sources: [...group.sources] },
    ]),
  );
}
