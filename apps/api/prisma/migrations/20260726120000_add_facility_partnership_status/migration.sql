CREATE TYPE "FacilityPartnershipStatus" AS ENUM ('MARKET_LEAD', 'PILOT', 'ACTIVE', 'SUSPENDED');

ALTER TABLE "facilities"
ADD COLUMN "partnershipStatus" "FacilityPartnershipStatus" NOT NULL DEFAULT 'MARKET_LEAD';

CREATE INDEX "facilities_partnershipStatus_idx" ON "facilities"("partnershipStatus");
