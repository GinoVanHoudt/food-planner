import { dayRange, type DayKey } from "../../lib/dates";
import { byName } from "../../lib/sort";
import { isCountable, type Amount } from "../../lib/units";
import { collectNeeds, MEALS, type DayPlan, type Slot } from "../planner/types";
import type { Recipe } from "../recipes/recipes";

export interface GeneratedItem {
  name: string;
  amounts: Amount[];
  /** The store section; null until one is picked for this ingredient. */
  sectionId: string | null;
  /** Names of the recipes that need this ingredient. */
  sources: string[];
}

interface BuildListInput {
  days: Map<DayKey, DayPlan>;
  recipes: Map<string, Recipe>;
  from: DayKey;
  to: DayKey;
  sectionOf: (name: string) => string | null | undefined;
  /** Ingredients that are always at home, like salt, are left out. */
  isAlwaysAtHome: (name: string) => boolean;
}

/** Whole items are rounded up (you can't buy 0.5 onion); other amounts to 2 decimals. */
function roundForShopping({ quantity, unit }: Amount): Amount {
  if (quantity === null) return { quantity, unit };
  return {
    quantity: isCountable(unit) ? Math.ceil(quantity - 1e-9) : Math.round(quantity * 100) / 100,
    unit,
  };
}

/** The meals with recipes from `from` to `to` (inclusive). */
function mealsWithRecipes(days: Map<DayKey, DayPlan>, from: DayKey, to: DayKey): Slot[] {
  return dayRange(from, to).flatMap((day) =>
    MEALS.flatMap((meal) => {
      const slot = days.get(day)?.[meal];
      return slot && slot.recipes.length > 0 ? [slot] : [];
    }),
  );
}

/**
 * Collects the ingredients of every meal planned between `from` and `to`, scaled to the planned
 * servings and merged by name, leaving out what is always at home.
 */
export function buildList({ days, recipes, from, to, sectionOf, isAlwaysAtHome }: BuildListInput) {
  const meals = mealsWithRecipes(days, from, to);
  const items: GeneratedItem[] = [];
  let atHome = 0;
  for (const need of collectNeeds(meals, recipes).values()) {
    if (isAlwaysAtHome(need.name)) {
      atHome++;
      continue;
    }
    const amounts = need.amounts
      .map(roundForShopping)
      // Amounts too small to show (e.g. 0.001 g after scaling) do not need buying.
      .filter(({ quantity }) => quantity !== 0);
    if (amounts.length === 0) continue;
    items.push({
      name: need.name,
      amounts,
      sectionId: sectionOf(need.name) ?? null,
      sources: need.sources,
    });
  }

  return { items: items.sort(byName), mealCount: meals.length, atHome };
}
