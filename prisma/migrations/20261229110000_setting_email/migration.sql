-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "email" TEXT NOT NULL DEFAULT '';


-- Start from the owner's sign-in email; the childminder can change it in Settings.
UPDATE "Setting" s SET "email" = u."email" FROM "User" u WHERE u."settingId" = s."id" AND u."role" = 'OWNER' AND s."email" = '';
