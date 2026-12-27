-- CreateEnum
CREATE TYPE "PrintColour" AS ENUM ('ANY', 'COLOUR', 'BLACK_WHITE');

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "copies" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "doubleSided" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "printColour" "PrintColour" NOT NULL DEFAULT 'ANY',
ADD COLUMN     "printNotes" TEXT NOT NULL DEFAULT '';

