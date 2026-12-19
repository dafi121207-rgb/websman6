-- AlterTable
ALTER TABLE "quiz_attempts"
ADD COLUMN "tabSwitchCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "focusEvents" TEXT NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "QuizSession"
ADD COLUMN "tabSwitchCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "focusEvents" TEXT NOT NULL DEFAULT '[]',
ADD COLUMN "lastFocusEventAt" TIMESTAMP(3);
