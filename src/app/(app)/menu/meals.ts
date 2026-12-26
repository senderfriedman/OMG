export const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "morningSnack", label: "Morning snack" },
  { key: "lunch", label: "Lunch" },
  { key: "afternoonSnack", label: "Afternoon snack" },
  { key: "tea", label: "Tea" },
  { key: "fruitVeg", label: "Fruit and veg" },
] as const;

export type MealKey = (typeof MEALS)[number]["key"];
