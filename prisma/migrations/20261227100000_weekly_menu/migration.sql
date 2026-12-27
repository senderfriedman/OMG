-- Menu: four meals (breakfast, dinner, fruit and veg, snack) and a weekly menu that repeats.
ALTER TABLE "MenuDay" ADD COLUMN "dinner" TEXT NOT NULL DEFAULT '';
ALTER TABLE "MenuDay" ADD COLUMN "snack" TEXT NOT NULL DEFAULT '';
UPDATE "MenuDay" SET
  "dinner" = CASE WHEN "lunch" <> '' THEN "lunch" ELSE "tea" END,
  "snack" = trim(BOTH ', ' FROM concat_ws(', ', NULLIF("morningSnack", ''), NULLIF("afternoonSnack", '')));
ALTER TABLE "MenuDay" DROP COLUMN "lunch", DROP COLUMN "tea", DROP COLUMN "morningSnack", DROP COLUMN "afternoonSnack";

-- Diary meals move to the same four meals.
ALTER TYPE "MealTime" RENAME TO "MealTime_old";
CREATE TYPE "MealTime" AS ENUM ('BREAKFAST', 'DINNER', 'FRUIT_VEG', 'SNACK');
ALTER TABLE "DiaryMeal" ALTER COLUMN "meal" TYPE "MealTime" USING (
  CASE "meal"::text
    WHEN 'LUNCH' THEN 'DINNER' WHEN 'TEA' THEN 'DINNER'
    WHEN 'MORNING_SNACK' THEN 'SNACK' WHEN 'AFTERNOON_SNACK' THEN 'SNACK'
    ELSE "meal"::text END
)::"MealTime";
DROP TYPE "MealTime_old";

CREATE TABLE "MenuWeekday" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "breakfast" TEXT NOT NULL DEFAULT '',
    "dinner" TEXT NOT NULL DEFAULT '',
    "fruitVeg" TEXT NOT NULL DEFAULT '',
    "snack" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MenuWeekday_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MenuWeekday_settingId_weekday_key" ON "MenuWeekday"("settingId", "weekday");
ALTER TABLE "MenuWeekday" ADD CONSTRAINT "MenuWeekday_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;
