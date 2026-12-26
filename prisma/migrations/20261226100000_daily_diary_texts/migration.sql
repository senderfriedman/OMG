-- CreateEnum
CREATE TYPE "MealTime" AS ENUM ('BREAKFAST', 'MORNING_SNACK', 'LUNCH', 'AFTERNOON_SNACK', 'TEA');

-- CreateEnum
CREATE TYPE "AmountEaten" AS ENUM ('ALL', 'MOST', 'SOME', 'NONE');

-- CreateEnum
CREATE TYPE "TextStatus" AS ENUM ('SENT', 'FAILED', 'NOT_SENT');

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "dailyText" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "textAddon" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "textSender" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "DiaryMeal" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "meal" "MealTime" NOT NULL,
    "food" TEXT NOT NULL,
    "amount" "AmountEaten" NOT NULL,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiaryMeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiarySleep" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3),
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiarySleep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyText" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "toName" TEXT NOT NULL,
    "toNumber" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "parts" INTEGER NOT NULL,
    "status" "TextStatus" NOT NULL,
    "error" TEXT NOT NULL DEFAULT '',
    "providerRef" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyText_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiaryMeal_childId_day_idx" ON "DiaryMeal"("childId", "day");

-- CreateIndex
CREATE INDEX "DiarySleep_childId_day_idx" ON "DiarySleep"("childId", "day");

-- CreateIndex
CREATE INDEX "DailyText_childId_day_idx" ON "DailyText"("childId", "day");

-- CreateIndex
CREATE INDEX "DailyText_settingId_createdAt_idx" ON "DailyText"("settingId", "createdAt");

-- AddForeignKey
ALTER TABLE "DiaryMeal" ADD CONSTRAINT "DiaryMeal_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryMeal" ADD CONSTRAINT "DiaryMeal_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiarySleep" ADD CONSTRAINT "DiarySleep_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiarySleep" ADD CONSTRAINT "DiarySleep_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyText" ADD CONSTRAINT "DailyText_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyText" ADD CONSTRAINT "DailyText_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

