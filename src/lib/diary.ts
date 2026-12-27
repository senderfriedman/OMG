import type { AmountEaten, MealTime } from "@prisma/client";

// The four meals, matching the menu, in the order they're served.
export const MEALS: { value: MealTime; label: string; menuField: "breakfast" | "dinner" | "fruitVeg" | "snack" }[] = [
  { value: "BREAKFAST", label: "Breakfast", menuField: "breakfast" },
  { value: "DINNER", label: "Dinner", menuField: "dinner" },
  { value: "FRUIT_VEG", label: "Fruit & veg", menuField: "fruitVeg" },
  { value: "SNACK", label: "Snack", menuField: "snack" },
];
export const mealLabel = (m: MealTime) => MEALS.find((x) => x.value === m)?.label ?? m;
export const AMOUNTS: AmountEaten[] = ["ALL", "MOST", "SOME", "NONE"];
export const AMOUNT_LABEL: Record<AmountEaten, string> = { ALL: "All", MOST: "Most", SOME: "Some", NONE: "None" };
export const FOOD_MAX = 120;
export const NOTE_MAX = 300; // kept short so the daily text stays affordable
export const BOTTLE_MAX_ML = 500;
