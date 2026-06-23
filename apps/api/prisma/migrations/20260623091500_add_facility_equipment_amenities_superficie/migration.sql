-- CreateEnum
CREATE TYPE "EquipmentType" AS ENUM ('CARDIO', 'FREE_WEIGHTS', 'MACHINES', 'CROSSFIT', 'BOXING', 'MAT_AREA', 'CYCLING', 'PILATES', 'CLIMBING', 'SWIMMING_LANE');

-- CreateEnum
CREATE TYPE "AmenityType" AS ENUM ('SAUNA', 'HAMMAM', 'JACUZZI', 'SPA', 'POOL', 'SHOWERS', 'LOCKERS', 'PARKING', 'WIFI', 'BAR', 'RESTAURANT', 'SHOP', 'CHILDCARE', 'TOWEL_SERVICE', 'PHYSIO');

-- AlterTable: drop old text[] amenities, add typed columns
ALTER TABLE "facilities"
  DROP COLUMN "amenities",
  ADD COLUMN "equipment"   "EquipmentType"[] NOT NULL DEFAULT ARRAY[]::"EquipmentType"[],
  ADD COLUMN "amenities"   "AmenityType"[]   NOT NULL DEFAULT ARRAY[]::"AmenityType"[],
  ADD COLUMN "superficie"  INTEGER;
