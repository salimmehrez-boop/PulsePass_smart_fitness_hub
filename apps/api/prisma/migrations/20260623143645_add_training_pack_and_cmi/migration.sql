/*
  Warnings:

  - You are about to drop the column `stripePaymentId` on the `event_registrations` table. All the data in the column will be lost.
  - You are about to drop the column `stripePaymentIntentId` on the `transactions` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "TrainingPackStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('PENDING', 'COMPLETED', 'SKIPPED');

-- AlterTable
ALTER TABLE "event_registrations" DROP COLUMN "stripePaymentId",
ADD COLUMN     "cmiOrderId" TEXT;

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "stripePaymentIntentId",
ADD COLUMN     "cmiOrderId" TEXT;

-- CreateTable
CREATE TABLE "training_pack_subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "status" "TrainingPackStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_pack_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_pack_sessions" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "weekNumber" INTEGER NOT NULL,
    "activity" TEXT NOT NULL,
    "facilityName" TEXT,
    "suggestedSlot" TIMESTAMP(3),
    "status" "SessionStatus" NOT NULL DEFAULT 'PENDING',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "training_pack_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "training_pack_subscriptions_userId_idx" ON "training_pack_subscriptions"("userId");

-- CreateIndex
CREATE INDEX "training_pack_subscriptions_eventId_idx" ON "training_pack_subscriptions"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "training_pack_subscriptions_userId_eventId_key" ON "training_pack_subscriptions"("userId", "eventId");

-- CreateIndex
CREATE INDEX "training_pack_sessions_subscriptionId_idx" ON "training_pack_sessions"("subscriptionId");

-- AddForeignKey
ALTER TABLE "training_pack_subscriptions" ADD CONSTRAINT "training_pack_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_pack_subscriptions" ADD CONSTRAINT "training_pack_subscriptions_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_pack_sessions" ADD CONSTRAINT "training_pack_sessions_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "training_pack_subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
