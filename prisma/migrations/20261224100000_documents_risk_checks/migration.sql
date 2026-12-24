-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('POLICY', 'FORM', 'CERTIFICATE', 'OTHER');

-- CreateEnum
CREATE TYPE "RiskArea" AS ENUM ('INDOORS', 'OUTDOORS', 'OUTINGS');

-- CreateEnum
CREATE TYPE "RiskResult" AS ENUM ('OK', 'ISSUE', 'NA');

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "settingId" TEXT,
    "title" TEXT NOT NULL,
    "category" "DocumentCategory" NOT NULL DEFAULT 'OTHER',
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskCheckItem" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "area" "RiskArea" NOT NULL,
    "label" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiskCheckItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskAssessment" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "completedById" TEXT,
    "completedByName" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "RiskAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskEntry" (
    "id" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "area" "RiskArea" NOT NULL,
    "label" TEXT NOT NULL,
    "result" "RiskResult" NOT NULL,
    "action" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RiskEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Document_settingId_createdAt_idx" ON "Document"("settingId", "createdAt");

-- CreateIndex
CREATE INDEX "RiskCheckItem_settingId_area_sortOrder_idx" ON "RiskCheckItem"("settingId", "area", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "RiskAssessment_settingId_day_key" ON "RiskAssessment"("settingId", "day");

-- CreateIndex
CREATE INDEX "RiskEntry_assessmentId_idx" ON "RiskEntry"("assessmentId");

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskCheckItem" ADD CONSTRAINT "RiskCheckItem_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskAssessment" ADD CONSTRAINT "RiskAssessment_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskAssessment" ADD CONSTRAINT "RiskAssessment_completedById_fkey" FOREIGN KEY ("completedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskEntry" ADD CONSTRAINT "RiskEntry_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "RiskAssessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

