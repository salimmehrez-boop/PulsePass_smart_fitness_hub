-- CreateEnum
CREATE TYPE "BuddySessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- AlterTable: convert TEXT column to enum, preserving existing data
-- Must drop default first, then change type, then restore default
ALTER TABLE "buddy_sessions" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "buddy_sessions"
  ALTER COLUMN "status" TYPE "BuddySessionStatus"
    USING "status"::"BuddySessionStatus";
ALTER TABLE "buddy_sessions"
  ALTER COLUMN "status" SET DEFAULT 'OPEN'::"BuddySessionStatus";
