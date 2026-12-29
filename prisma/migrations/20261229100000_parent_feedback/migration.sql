-- CreateEnum
CREATE TYPE "FeedbackSchedule" AS ENUM ('MANUAL', 'TERMLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "FeedbackKind" AS ENUM ('RATING', 'YES_NO', 'CHOICE', 'SHORT', 'LONG');

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "feedbackIntro" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "feedbackPushed" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "feedbackSchedule" "FeedbackSchedule" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "feedbackYearlyOn" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "FeedbackQuestion" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "kind" "FeedbackKind" NOT NULL,
    "options" TEXT[],
    "required" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackRound" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closesAt" TIMESTAMP(3) NOT NULL,
    "scheduleKey" TEXT,
    "sentByName" TEXT NOT NULL DEFAULT '',
    "intro" TEXT NOT NULL DEFAULT '',
    "questions" JSONB NOT NULL,
    "actionNotes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "FeedbackRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackInvite" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "error" TEXT NOT NULL DEFAULT '',
    "used" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "FeedbackInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeedbackResponse" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "submittedOn" DATE NOT NULL,
    "overall" INTEGER NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "answers" JSONB NOT NULL,

    CONSTRAINT "FeedbackResponse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FeedbackQuestion_settingId_idx" ON "FeedbackQuestion"("settingId");

-- CreateIndex
CREATE INDEX "FeedbackRound_settingId_idx" ON "FeedbackRound"("settingId");

-- CreateIndex
CREATE UNIQUE INDEX "FeedbackRound_settingId_scheduleKey_key" ON "FeedbackRound"("settingId", "scheduleKey");

-- CreateIndex
CREATE UNIQUE INDEX "FeedbackInvite_tokenHash_key" ON "FeedbackInvite"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "FeedbackInvite_roundId_email_key" ON "FeedbackInvite"("roundId", "email");

-- CreateIndex
CREATE INDEX "FeedbackResponse_settingId_submittedOn_idx" ON "FeedbackResponse"("settingId", "submittedOn");

-- AddForeignKey
ALTER TABLE "FeedbackQuestion" ADD CONSTRAINT "FeedbackQuestion_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackRound" ADD CONSTRAINT "FeedbackRound_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackInvite" ADD CONSTRAINT "FeedbackInvite_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "FeedbackRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackResponse" ADD CONSTRAINT "FeedbackResponse_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "FeedbackRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeedbackResponse" ADD CONSTRAINT "FeedbackResponse_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "Setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

