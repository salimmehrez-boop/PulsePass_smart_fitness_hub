-- CreateEnum
CREATE TYPE "BuddyConnectionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "ActivityVisibility" AS ENUM ('PRIVATE', 'FRIENDS', 'PUBLIC');

-- CreateEnum
CREATE TYPE "CasualActivityStatus" AS ENUM ('OPEN', 'FULL', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ParticipantStatus" AS ENUM ('INVITED', 'ACCEPTED', 'DECLINED', 'JOINED', 'REMOVED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ActivityType" ADD VALUE 'BASKETBALL';
ALTER TYPE "ActivityType" ADD VALUE 'VOLLEYBALL';
ALTER TYPE "ActivityType" ADD VALUE 'FISHING';
ALTER TYPE "ActivityType" ADD VALUE 'OTHER';

-- DropIndex
DROP INDEX "messages_conversationId_idx";

-- CreateTable
CREATE TABLE "buddy_connections" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "addresseeId" TEXT NOT NULL,
    "status" "BuddyConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "buddy_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "casual_activities" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "activityType" "ActivityType",
    "customActivityLabel" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3),
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "maxParticipants" INTEGER,
    "visibility" "ActivityVisibility" NOT NULL DEFAULT 'PRIVATE',
    "status" "CasualActivityStatus" NOT NULL DEFAULT 'OPEN',
    "coverPhotoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "casual_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "casual_activity_participants" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ParticipantStatus" NOT NULL DEFAULT 'INVITED',
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "casual_activity_participants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "buddy_connections_requesterId_idx" ON "buddy_connections"("requesterId");

-- CreateIndex
CREATE INDEX "buddy_connections_addresseeId_idx" ON "buddy_connections"("addresseeId");

-- CreateIndex
CREATE UNIQUE INDEX "buddy_connections_requesterId_addresseeId_key" ON "buddy_connections"("requesterId", "addresseeId");

-- CreateIndex
CREATE INDEX "casual_activities_organizerId_idx" ON "casual_activities"("organizerId");

-- CreateIndex
CREATE INDEX "casual_activities_startAt_idx" ON "casual_activities"("startAt");

-- CreateIndex
CREATE INDEX "casual_activities_status_idx" ON "casual_activities"("status");

-- CreateIndex
CREATE INDEX "casual_activities_visibility_idx" ON "casual_activities"("visibility");

-- CreateIndex
CREATE INDEX "casual_activity_participants_activityId_idx" ON "casual_activity_participants"("activityId");

-- CreateIndex
CREATE INDEX "casual_activity_participants_userId_idx" ON "casual_activity_participants"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "casual_activity_participants_activityId_userId_key" ON "casual_activity_participants"("activityId", "userId");

-- CreateIndex
CREATE INDEX "bookings_userId_status_idx" ON "bookings"("userId", "status");

-- CreateIndex
CREATE INDEX "event_registrations_userId_status_idx" ON "event_registrations"("userId", "status");

-- CreateIndex
CREATE INDEX "events_status_startAt_idx" ON "events"("status", "startAt");

-- CreateIndex
CREATE INDEX "messages_conversationId_createdAt_idx" ON "messages"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "transactions_walletId_idx" ON "transactions"("walletId");

-- CreateIndex
CREATE INDEX "transactions_cmiOrderId_idx" ON "transactions"("cmiOrderId");

-- AddForeignKey
ALTER TABLE "buddy_connections" ADD CONSTRAINT "buddy_connections_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buddy_connections" ADD CONSTRAINT "buddy_connections_addresseeId_fkey" FOREIGN KEY ("addresseeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "casual_activities" ADD CONSTRAINT "casual_activities_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "casual_activity_participants" ADD CONSTRAINT "casual_activity_participants_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "casual_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "casual_activity_participants" ADD CONSTRAINT "casual_activity_participants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
