-- AlterTable
ALTER TABLE "attendance_sessions" ADD COLUMN "deadline" TIMESTAMP(3),
ADD COLUMN "mode" TEXT NOT NULL DEFAULT 'GPS',
ADD COLUMN "locationName" TEXT,
ADD COLUMN "qrSecret" TEXT;

-- AlterTable
ALTER TABLE "attendances" ADD COLUMN "method" TEXT;

-- CreateTable
CREATE TABLE "attendance_locations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "radiusMeters" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "defaultMode" TEXT NOT NULL DEFAULT 'GPS',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attendance_settings_pkey" PRIMARY KEY ("id")
);

-- Access is handled by authenticated Next.js routes, not the public Data API.
ALTER TABLE "attendance_locations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "attendance_settings" ENABLE ROW LEVEL SECURITY;
