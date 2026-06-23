-- AlterTable
ALTER TABLE "event_wall_posts" ADD COLUMN     "archivedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "event_wall_posts_archivedAt_idx" ON "event_wall_posts"("archivedAt");
