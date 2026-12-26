-- AlterEnum
ALTER TYPE "MealTime" ADD VALUE 'FRUIT_VEG';

-- AlterTable
ALTER TABLE "MenuDay" ADD COLUMN     "fruitVeg" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "DiaryBottle" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,
    "ml" INTEGER NOT NULL,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiaryBottle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiaryNote" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "text" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiaryNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiaryBottle_childId_day_idx" ON "DiaryBottle"("childId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "DiaryNote_childId_day_key" ON "DiaryNote"("childId", "day");

-- AddForeignKey
ALTER TABLE "DiaryBottle" ADD CONSTRAINT "DiaryBottle_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryBottle" ADD CONSTRAINT "DiaryBottle_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryNote" ADD CONSTRAINT "DiaryNote_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiaryNote" ADD CONSTRAINT "DiaryNote_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

