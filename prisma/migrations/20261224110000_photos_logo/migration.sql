-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "brandColor" TEXT;

-- CreateTable
CREATE TABLE "ChildPhoto" (
    "childId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "consentConfirmed" BOOLEAN NOT NULL,
    "addedByName" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChildPhoto_pkey" PRIMARY KEY ("childId")
);

-- CreateTable
CREATE TABLE "SettingLogo" (
    "settingId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingLogo_pkey" PRIMARY KEY ("settingId")
);

-- AddForeignKey
ALTER TABLE "ChildPhoto" ADD CONSTRAINT "ChildPhoto_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettingLogo" ADD CONSTRAINT "SettingLogo_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

