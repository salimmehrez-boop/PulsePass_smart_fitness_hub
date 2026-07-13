CREATE TYPE "FundingSource" AS ENUM ('EMPLOYER', 'EMPLOYEE', 'PROMOTIONAL');
CREATE TYPE "PayableStatus" AS ENUM ('PENDING', 'ELIGIBLE', 'IN_BATCH', 'PAID', 'FAILED', 'DISPUTED', 'CANCELLED');
CREATE TYPE "SettlementBatchStatus" AS ENUM ('DRAFT', 'APPROVED', 'PROCESSING', 'PAID', 'FAILED');

ALTER TABLE "wallets"
  ADD COLUMN "employerBalance" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "employeeBalance" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "promotionalBalance" INTEGER NOT NULL DEFAULT 0;

-- Existing balances predate source attribution and are treated as employee-funded.
UPDATE "wallets" SET "employeeBalance" = "balance";

ALTER TABLE "transactions"
  ADD COLUMN "organizationId" TEXT,
  ADD COLUMN "fundingSource" "FundingSource";

ALTER TABLE "time_slots"
  ADD COLUMN "gymPayoutMad" INTEGER,
  ADD COLUMN "commissionRateBps" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "cancellationWindowHours" INTEGER NOT NULL DEFAULT 24;

ALTER TABLE "bookings"
  ADD COLUMN "organizationId" TEXT,
  ADD COLUMN "cancellationDeadline" TIMESTAMP(3),
  ADD COLUMN "gymPayoutMad" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "commissionRateBps" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "commissionMad" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "netGymPayableMad" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "employerCreditsDeducted" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "employeeCreditsDeducted" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "promotionalCreditsDeducted" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "noShowMarkedAt" TIMESTAMP(3);

CREATE TABLE "settlement_batches" (
  "id" TEXT NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "status" "SettlementBatchStatus" NOT NULL DEFAULT 'DRAFT',
  "grossAmountMad" INTEGER NOT NULL DEFAULT 0,
  "commissionAmountMad" INTEGER NOT NULL DEFAULT 0,
  "netAmountMad" INTEGER NOT NULL DEFAULT 0,
  "externalReference" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "settlement_batches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "gym_payables" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "partnerId" TEXT NOT NULL,
  "facilityId" TEXT NOT NULL,
  "grossAmountMad" INTEGER NOT NULL,
  "commissionMad" INTEGER NOT NULL,
  "netAmountMad" INTEGER NOT NULL,
  "status" "PayableStatus" NOT NULL DEFAULT 'PENDING',
  "eligibleAt" TIMESTAMP(3) NOT NULL,
  "batchId" TEXT,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "gym_payables_pkey" PRIMARY KEY ("id")
);

UPDATE "bookings" b
SET
  "cancellationDeadline" = ts."startAt" - (ts."cancellationWindowHours" * INTERVAL '1 hour'),
  "gymPayoutMad" = COALESCE(ts."gymPayoutMad", ts."creditCost"),
  "commissionRateBps" = ts."commissionRateBps",
  "commissionMad" = ROUND(COALESCE(ts."gymPayoutMad", ts."creditCost") * ts."commissionRateBps" / 10000.0),
  "netGymPayableMad" = COALESCE(ts."gymPayoutMad", ts."creditCost") - ROUND(COALESCE(ts."gymPayoutMad", ts."creditCost") * ts."commissionRateBps" / 10000.0),
  "employeeCreditsDeducted" = b."creditsDeducted"
FROM "time_slots" ts
WHERE b."slotId" = ts."id";

INSERT INTO "gym_payables" (
  "id", "bookingId", "partnerId", "facilityId", "grossAmountMad", "commissionMad",
  "netAmountMad", "status", "eligibleAt", "createdAt", "updatedAt"
)
SELECT
  gen_random_uuid()::text,
  b."id",
  f."partnerId",
  f."id",
  b."gymPayoutMad",
  b."commissionMad",
  b."netGymPayableMad",
  CASE
    WHEN b."status" = 'CANCELLED' THEN 'CANCELLED'::"PayableStatus"
    WHEN ts."endAt" <= CURRENT_TIMESTAMP THEN 'ELIGIBLE'::"PayableStatus"
    ELSE 'PENDING'::"PayableStatus"
  END,
  ts."endAt",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "bookings" b
JOIN "time_slots" ts ON ts."id" = b."slotId"
JOIN "facilities" f ON f."id" = ts."facilityId";

CREATE UNIQUE INDEX "gym_payables_bookingId_key" ON "gym_payables"("bookingId");
CREATE INDEX "transactions_bookingId_idx" ON "transactions"("bookingId");
CREATE INDEX "transactions_organizationId_idx" ON "transactions"("organizationId");
CREATE INDEX "bookings_organizationId_idx" ON "bookings"("organizationId");
CREATE INDEX "gym_payables_partnerId_status_idx" ON "gym_payables"("partnerId", "status");
CREATE INDEX "gym_payables_facilityId_idx" ON "gym_payables"("facilityId");
CREATE INDEX "gym_payables_status_eligibleAt_idx" ON "gym_payables"("status", "eligibleAt");
CREATE INDEX "gym_payables_batchId_idx" ON "gym_payables"("batchId");
CREATE INDEX "settlement_batches_status_createdAt_idx" ON "settlement_batches"("status", "createdAt");
CREATE INDEX "settlement_batches_periodStart_periodEnd_idx" ON "settlement_batches"("periodStart", "periodEnd");

ALTER TABLE "transactions" ADD CONSTRAINT "transactions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "gym_payables" ADD CONSTRAINT "gym_payables_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "gym_payables" ADD CONSTRAINT "gym_payables_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "gym_payables" ADD CONSTRAINT "gym_payables_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "gym_payables" ADD CONSTRAINT "gym_payables_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "settlement_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
