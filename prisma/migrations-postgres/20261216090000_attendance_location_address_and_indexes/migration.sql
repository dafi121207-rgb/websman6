-- AlterTable
ALTER TABLE "attendance_locations" ADD COLUMN "address" TEXT;

-- CreateIndex
CREATE INDEX "attendance_sessions_date_idx" ON "attendance_sessions"("date");

-- CreateIndex
CREATE INDEX "attendance_sessions_kelas_date_idx" ON "attendance_sessions"("kelas", "date");

-- CreateIndex
CREATE INDEX "attendances_userId_createdAt_idx" ON "attendances"("userId", "createdAt");
