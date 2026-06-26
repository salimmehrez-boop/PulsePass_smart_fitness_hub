-- Restore array defaults dropped by 20260623130000_add_carpool_geo
ALTER TABLE "facilities" ALTER COLUMN "equipment" SET DEFAULT ARRAY[]::"EquipmentType"[];
ALTER TABLE "facilities" ALTER COLUMN "amenities" SET DEFAULT ARRAY[]::"AmenityType"[];
