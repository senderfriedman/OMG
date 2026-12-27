-- CreateTable
CREATE TABLE "WeekTheme" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "weekStart" DATE NOT NULL,
    "theme" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeekTheme_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeekTheme_settingId_weekStart_key" ON "WeekTheme"("settingId", "weekStart");

-- AddForeignKey
ALTER TABLE "WeekTheme" ADD CONSTRAINT "WeekTheme_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

