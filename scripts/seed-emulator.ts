/**
 * Seeds the local Firestore emulator with a member and some sample data.
 *
 *   vpx scripts/seed-emulator.ts [member-email]
 *
 * Sign in through the Auth emulator's fake Google screen with the same email.
 */
import { EMULATOR_PROJECT, firestore } from "./firestore-rest.ts";

const db = firestore({ project: EMULATOR_PROJECT, emulator: true, token: "owner" });

function dayKey(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const ingredient = (quantity: number | null, unit: string, name: string) => ({
  quantity,
  unit,
  name,
});

const recipes = {
  chili: {
    name: "Chili sin carne",
    servings: 4,
    tags: ["veggie", "batch"],
    sourceUrl: "",
    instructions: "Fry onion and garlic.\nAdd the rest and simmer for 30 minutes.",
    ingredients: [
      ingredient(2, "", "Onion"),
      ingredient(2, "cloves", "Garlic"),
      ingredient(1, "", "Bell pepper"),
      ingredient(2, "cans", "Kidney beans"),
      ingredient(400, "g", "Chopped tomatoes"),
      ingredient(1, "tbsp", "Chili powder"),
      ingredient(250, "g", "Rice"),
      ingredient(null, "", "Salt"),
    ],
  },
  pesto: {
    name: "Pasta pesto",
    servings: 4,
    tags: ["quick", "veggie"],
    sourceUrl: "",
    instructions: "Cook the pasta, stir in pesto and tomatoes.",
    ingredients: [
      ingredient(500, "g", "Pasta"),
      ingredient(190, "g", "Pesto"),
      ingredient(250, "g", "Cherry tomatoes"),
      ingredient(50, "g", "Parmesan"),
      ingredient(1, "tbsp", "Olive oil"),
    ],
  },
  curry: {
    name: "Chicken curry",
    servings: 2,
    tags: ["quick"],
    sourceUrl: "https://example.com/chicken-curry",
    instructions: "Brown the chicken, add curry paste and coconut milk, simmer 15 minutes.",
    ingredients: [
      ingredient(300, "g", "Chicken breast"),
      ingredient(1, "", "Onion"),
      ingredient(400, "ml", "Coconut milk"),
      ingredient(2, "tbsp", "Curry paste"),
      ingredient(150, "g", "Rice"),
    ],
  },
};

const sections: Record<string, string> = {
  onion: "fruit-veg",
  garlic: "fruit-veg",
  "bell pepper": "fruit-veg",
  "cherry tomatoes": "fruit-veg",
  "chicken breast": "meat-fish",
  parmesan: "dairy-eggs",
  pasta: "pantry",
  rice: "pantry",
  "kidney beans": "pantry",
  "chopped tomatoes": "pantry",
  "coconut milk": "pantry",
};

/** Never put on a generated list. */
const alwaysAtHome = ["salt", "olive oil"];

const email = (process.argv[2] ?? "you@example.com").toLowerCase();

await db.set(`members/${email}`, { name: "Seeded member" });
for (const [id, recipe] of Object.entries(recipes)) await db.set(`recipes/${id}`, recipe);
for (const [key, sectionId] of Object.entries(sections)) {
  await db.set(`ingredients/${key}`, { name: key, sectionId });
}
for (const key of alwaysAtHome) {
  await db.set(`ingredients/${key}`, { name: key, always: true });
}
await db.set(`plan/${dayKey(0)}`, {
  dinner: { recipes: [{ recipeId: "chili", servings: 4 }], note: "" },
});
await db.set(`plan/${dayKey(1)}`, {
  lunch: { recipes: [], note: "Leftovers: Chili sin carne" },
  dinner: { recipes: [{ recipeId: "curry", servings: 2 }], note: "" },
});
await db.set(`plan/${dayKey(3)}`, {
  dinner: { recipes: [{ recipeId: "pesto", servings: 4 }], note: "" },
});

console.log(
  `Seeded emulator: member ${email}, ${Object.keys(recipes).length} recipes, 3 planned days, ${alwaysAtHome.length} ingredients always at home.`,
);
