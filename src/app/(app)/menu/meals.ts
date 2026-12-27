// The four meals on the menu, in the order they're served.
export const MEALS = [
  { key: "breakfast", label: "Breakfast", icon: "🥣" },
  { key: "dinner", label: "Dinner", icon: "🍝" },
  { key: "fruitVeg", label: "Fruit & veg", icon: "🥕" },
  { key: "snack", label: "Snack", icon: "🍪" },
] as const;

export type MealKey = (typeof MEALS)[number]["key"];
export const MEAL_MAX = 150;
