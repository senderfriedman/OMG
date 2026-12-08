-- CreateEnum
CREATE TYPE "InformMethod" AS ENUM ('IN_PERSON', 'PHONE', 'MESSAGE');

-- CreateTable
CREATE TABLE "MedicinePermission" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "medicineName" TEXT NOT NULL,
    "prescribed" BOOLEAN NOT NULL,
    "dosage" TEXT NOT NULL,
    "whenToGive" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "parentName" TEXT NOT NULL,
    "permissionDate" DATE NOT NULL,
    "permissionForm" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "MedicinePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineDose" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "givenAt" TIMESTAMP(3) NOT NULL,
    "dose" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "givenById" TEXT,
    "parentInformedAt" TIMESTAMP(3),
    "parentInformedHow" "InformMethod",
    "parentInformedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MedicineDose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Accident" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "location" TEXT NOT NULL,
    "whatHappened" TEXT NOT NULL,
    "injury" TEXT NOT NULL,
    "firstAid" TEXT NOT NULL,
    "recordedById" TEXT,
    "parentInformedAt" TIMESTAMP(3),
    "parentInformedHow" "InformMethod",
    "parentInformedById" TEXT,
    "serious" BOOLEAN NOT NULL DEFAULT false,
    "ofstedNotifiedAt" TIMESTAMP(3),
    "ofstedReference" TEXT NOT NULL DEFAULT '',
    "agencyNotifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Accident_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MedicinePermission_settingId_idx" ON "MedicinePermission"("settingId");

-- CreateIndex
CREATE INDEX "MedicinePermission_childId_idx" ON "MedicinePermission"("childId");

-- CreateIndex
CREATE INDEX "MedicineDose_settingId_givenAt_idx" ON "MedicineDose"("settingId", "givenAt");

-- CreateIndex
CREATE INDEX "MedicineDose_permissionId_idx" ON "MedicineDose"("permissionId");

-- CreateIndex
CREATE INDEX "Accident_settingId_occurredAt_idx" ON "Accident"("settingId", "occurredAt");

-- CreateIndex
CREATE INDEX "Accident_childId_idx" ON "Accident"("childId");

-- AddForeignKey
ALTER TABLE "MedicinePermission" ADD CONSTRAINT "MedicinePermission_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicinePermission" ADD CONSTRAINT "MedicinePermission_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicinePermission" ADD CONSTRAINT "MedicinePermission_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineDose" ADD CONSTRAINT "MedicineDose_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineDose" ADD CONSTRAINT "MedicineDose_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineDose" ADD CONSTRAINT "MedicineDose_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "MedicinePermission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineDose" ADD CONSTRAINT "MedicineDose_givenById_fkey" FOREIGN KEY ("givenById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineDose" ADD CONSTRAINT "MedicineDose_parentInformedById_fkey" FOREIGN KEY ("parentInformedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accident" ADD CONSTRAINT "Accident_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accident" ADD CONSTRAINT "Accident_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accident" ADD CONSTRAINT "Accident_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accident" ADD CONSTRAINT "Accident_parentInformedById_fkey" FOREIGN KEY ("parentInformedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

