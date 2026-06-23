-- CreateEnum
CREATE TYPE "WearableMetric" AS ENUM ('STEPS', 'ACTIVE_MINUTES', 'CALORIES_BURNED', 'WORKOUTS', 'DISTANCE_METERS');

-- CreateTable
CREATE TABLE "wearable_data_points" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "WearableProvider" NOT NULL,
    "date" TEXT NOT NULL,
    "metric" "WearableMetric" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wearable_data_points_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wearable_data_points_userId_idx" ON "wearable_data_points"("userId");

-- CreateIndex
CREATE INDEX "wearable_data_points_date_idx" ON "wearable_data_points"("date");

-- CreateIndex
CREATE UNIQUE INDEX "wearable_data_points_userId_provider_date_metric_key" ON "wearable_data_points"("userId", "provider", "date", "metric");

-- AddForeignKey
ALTER TABLE "wearable_data_points" ADD CONSTRAINT "wearable_data_points_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
