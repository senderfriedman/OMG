-- CreateEnum
CREATE TYPE "EyfsArea" AS ENUM ('CL', 'PD', 'PSED', 'LIT', 'MATHS', 'UW', 'EAD');

-- CreateTable
CREATE TABLE "Observation" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "observedOn" DATE NOT NULL,
    "areas" "EyfsArea"[],
    "note" TEXT NOT NULL,
    "nextSteps" TEXT NOT NULL DEFAULT '',
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Observation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgressCheck" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "completedOn" DATE NOT NULL,
    "psed" TEXT NOT NULL,
    "cl" TEXT NOT NULL,
    "pd" TEXT NOT NULL,
    "strengths" TEXT NOT NULL DEFAULT '',
    "support" TEXT NOT NULL DEFAULT '',
    "parentSharedOn" DATE,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuDay" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "breakfast" TEXT NOT NULL DEFAULT '',
    "morningSnack" TEXT NOT NULL DEFAULT '',
    "lunch" TEXT NOT NULL DEFAULT '',
    "afternoonSnack" TEXT NOT NULL DEFAULT '',
    "tea" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannedActivity" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "time" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "areas" "EyfsArea"[],
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlannedActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Observation_childId_observedOn_idx" ON "Observation"("childId", "observedOn");

-- CreateIndex
CREATE INDEX "Observation_settingId_idx" ON "Observation"("settingId");

-- CreateIndex
CREATE INDEX "ProgressCheck_childId_idx" ON "ProgressCheck"("childId");

-- CreateIndex
CREATE UNIQUE INDEX "MenuDay_settingId_day_key" ON "MenuDay"("settingId", "day");

-- CreateIndex
CREATE INDEX "PlannedActivity_settingId_day_idx" ON "PlannedActivity"("settingId", "day");

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressCheck" ADD CONSTRAINT "ProgressCheck_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressCheck" ADD CONSTRAINT "ProgressCheck_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressCheck" ADD CONSTRAINT "ProgressCheck_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuDay" ADD CONSTRAINT "MenuDay_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedActivity" ADD CONSTRAINT "PlannedActivity_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlannedActivity" ADD CONSTRAINT "PlannedActivity_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

