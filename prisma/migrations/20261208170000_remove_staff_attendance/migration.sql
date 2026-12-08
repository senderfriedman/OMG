-- DropForeignKey
ALTER TABLE "StaffAttendance" DROP CONSTRAINT "StaffAttendance_settingId_fkey";

-- DropForeignKey
ALTER TABLE "StaffAttendance" DROP CONSTRAINT "StaffAttendance_userId_fkey";

-- DropTable
DROP TABLE "StaffAttendance";

