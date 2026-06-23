-- Extend ActivityType with event-specific sport types
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'TRIATHLON';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'CYCLING';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'HIKING';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'TENNIS';
ALTER TYPE "ActivityType" ADD VALUE IF NOT EXISTS 'FOOTBALL';

-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('OFFICIAL_COMPETITION', 'SOCIAL_LEISURE');

-- CreateEnum
CREATE TYPE "EventLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'EXPERT');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'FULL', 'ONGOING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('PENDING_DOCUMENTS', 'PENDING_PAYMENT', 'CONFIRMED', 'WAITLISTED', 'CANCELLED');

-- CreateTable events
CREATE TABLE "events" (
  "id"               TEXT NOT NULL,
  "organizerId"      TEXT NOT NULL,
  "title"            TEXT NOT NULL,
  "description"      TEXT NOT NULL,
  "category"         "EventCategory" NOT NULL,
  "level"            "EventLevel" NOT NULL,
  "activityType"     "ActivityType" NOT NULL,
  "startAt"          TIMESTAMP(3) NOT NULL,
  "endAt"            TIMESTAMP(3) NOT NULL,
  "address"          TEXT NOT NULL,
  "latitude"         DOUBLE PRECISION NOT NULL,
  "longitude"        DOUBLE PRECISION NOT NULL,
  "routeGeoJson"     JSONB,
  "coverPhotoUrl"    TEXT,
  "capacity"         INTEGER NOT NULL,
  "registeredCount"  INTEGER NOT NULL DEFAULT 0,
  "price"            INTEGER NOT NULL DEFAULT 0,
  "requiresMedical"  BOOLEAN NOT NULL DEFAULT false,
  "customFormFields" JSONB NOT NULL DEFAULT '[]',
  "status"           "EventStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"        TIMESTAMP(3) NOT NULL,

  CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable event_registrations
CREATE TABLE "event_registrations" (
  "id"              TEXT NOT NULL,
  "eventId"         TEXT NOT NULL,
  "userId"          TEXT NOT NULL,
  "status"          "RegistrationStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "formAnswers"     JSONB NOT NULL DEFAULT '{}',
  "medicalDocUrl"   TEXT,
  "bibNumber"       TEXT,
  "waveGroup"       TEXT,
  "stripePaymentId" TEXT,
  "walletPassId"    TEXT,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL,

  CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable event_wall_posts
CREATE TABLE "event_wall_posts" (
  "id"        TEXT NOT NULL,
  "eventId"   TEXT NOT NULL,
  "authorId"  TEXT NOT NULL,
  "content"   TEXT NOT NULL,
  "photoUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "likes"     INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "event_wall_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable event_wall_replies
CREATE TABLE "event_wall_replies" (
  "id"        TEXT NOT NULL,
  "postId"    TEXT NOT NULL,
  "authorId"  TEXT NOT NULL,
  "content"   TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "event_wall_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable carpool_offers
CREATE TABLE "carpool_offers" (
  "id"            TEXT NOT NULL,
  "eventId"       TEXT NOT NULL,
  "driverId"      TEXT NOT NULL,
  "departureCity" TEXT NOT NULL,
  "departureAt"   TIMESTAMP(3) NOT NULL,
  "seats"         INTEGER NOT NULL,
  "acceptsBike"   BOOLEAN NOT NULL DEFAULT false,
  "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "carpool_offers_pkey" PRIMARY KEY ("id")
);

-- Unique constraints
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_bibNumber_key" UNIQUE ("bibNumber");
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_eventId_userId_key" UNIQUE ("eventId", "userId");

-- Foreign keys
ALTER TABLE "events" ADD CONSTRAINT "events_organizerId_fkey"
  FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_wall_posts" ADD CONSTRAINT "event_wall_posts_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_wall_posts" ADD CONSTRAINT "event_wall_posts_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "event_wall_replies" ADD CONSTRAINT "event_wall_replies_postId_fkey"
  FOREIGN KEY ("postId") REFERENCES "event_wall_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "event_wall_replies" ADD CONSTRAINT "event_wall_replies_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "carpool_offers" ADD CONSTRAINT "carpool_offers_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "carpool_offers" ADD CONSTRAINT "carpool_offers_driverId_fkey"
  FOREIGN KEY ("driverId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Indexes
CREATE INDEX "events_startAt_idx" ON "events"("startAt");
CREATE INDEX "events_category_idx" ON "events"("category");
CREATE INDEX "events_status_idx" ON "events"("status");
CREATE INDEX "event_registrations_eventId_idx" ON "event_registrations"("eventId");
CREATE INDEX "event_registrations_userId_idx" ON "event_registrations"("userId");
CREATE INDEX "event_wall_posts_eventId_idx" ON "event_wall_posts"("eventId");
CREATE INDEX "event_wall_replies_postId_idx" ON "event_wall_replies"("postId");
CREATE INDEX "carpool_offers_eventId_idx" ON "carpool_offers"("eventId");
