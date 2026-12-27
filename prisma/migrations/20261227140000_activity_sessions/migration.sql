-- Each planned activity is in the morning or the afternoon.
CREATE TYPE "DaySession" AS ENUM ('MORNING', 'AFTERNOON');
ALTER TABLE "PlannedActivity" ADD COLUMN "session" "DaySession" NOT NULL DEFAULT 'MORNING';
-- Existing activities with a time from 12:00 move to the afternoon.
UPDATE "PlannedActivity" SET "session" = 'AFTERNOON' WHERE "time" >= '12:00';
