-- AlterTable
ALTER TABLE "Child" ADD COLUMN     "aboutChild" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "collectionNote" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "gpAddress" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "gpName" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "gpPhone" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "knownAs" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "smartsuiteId" TEXT,
ADD COLUMN     "smartsuiteSyncedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Contact" ADD COLUMN     "smartsuiteKey" TEXT;

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "smartsuiteId" TEXT;

-- CreateTable
CREATE TABLE "Term" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE NOT NULL,

    CONSTRAINT "Term_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncLog" (
    "id" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordId" TEXT NOT NULL DEFAULT '',
    "settingId" TEXT,
    "result" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "SyncLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Term_name_key" ON "Term"("name");

-- CreateIndex
CREATE INDEX "SyncLog_at_idx" ON "SyncLog"("at");

-- CreateIndex
CREATE UNIQUE INDEX "Child_smartsuiteId_key" ON "Child"("smartsuiteId");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_childId_smartsuiteKey_key" ON "Contact"("childId", "smartsuiteKey");

-- CreateIndex
CREATE UNIQUE INDEX "Setting_smartsuiteId_key" ON "Setting"("smartsuiteId");


-- Starting term dates (England, typical). The OMG team can change them on the SmartSuite page.
INSERT INTO "Term" ("id", "name", "startDate") VALUES
  ('term_autumn_2026', 'Autumn 2026', '2026-09-03'),
  ('term_spring_2027', 'Spring 2027', '2027-01-04'),
  ('term_summer_2027', 'Summer 2027', '2027-04-19');
