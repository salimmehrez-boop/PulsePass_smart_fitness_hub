-- AlterTable
ALTER TABLE "carpool_offers" ADD COLUMN     "departureLatitude" DOUBLE PRECISION,
ADD COLUMN     "departureLongitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "event_wall_posts" ALTER COLUMN "photoUrls" DROP DEFAULT;

-- AlterTable
ALTER TABLE "facilities" ALTER COLUMN "equipment" DROP DEFAULT,
ALTER COLUMN "amenities" DROP DEFAULT;
