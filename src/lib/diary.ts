import type { AmountEaten, MealTime } from "@prisma/client";

export const MEALS: { value: MealTime; label: string; menuField: "breakfast" | "morningSnack" | "lunch" | "afternoonSnack" | "tea" }[] = [
  { value: "BREAKFAST", label: "Breakfast", menuField: "breakfast" },
  { value: "MORNING_SNACK", label: "Morning snack", menuField: "morningSnack" },
  { value: "LUNCH", label: "Lunch", menuField: "lunch" },
  { value: "AFTERNOON_SNACK", label: "Afternoon snack", menuField: "afternoonSnack" },
  { value: "TEA", label: "Tea", menuField: "tea" },
];
export const mealLabel = (m: MealTime) => MEALS.find((x) => x.value === m)?.label ?? m;
export const AMOUNTS: AmountEaten[] = ["ALL", "MOST", "SOME", "NONE"];
export const AMOUNT_LABEL: Record<AmountEaten, string> = { ALL: "All", MOST: "Most", SOME: "Some", NONE: "None" };
export const FOOD_MAX = 120;
