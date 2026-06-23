-- CreateEnum
CREATE TYPE "BuddySessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- AlterTable: convert TEXT column to enum, preserving existing data
ALTER TABLE "buddy_sessions"
  ALTER COLUMN "status" TYPE "BuddySessionStatus"
    USING "status"::"BuddySessionStatus",
  ALTER COLUMN "status" SET DEFAULT 'OPEN'::"BuddySessionStatus";
