-- Add check-in timestamp to event registrations
ALTER TABLE "event_registrations" ADD COLUMN "checkedInAt" TIMESTAMP(3);
