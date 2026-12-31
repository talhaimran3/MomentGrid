CREATE TABLE "ResearchRecord" ("owner" TEXT NOT NULL, "videoId" TEXT NOT NULL, "video" JSONB NOT NULL, "shortlisted" BOOLEAN NOT NULL DEFAULT false, "updatedAt" TIMESTAMP(3) NOT NULL, PRIMARY KEY ("owner", "videoId"));
CREATE INDEX "ResearchRecord_updatedAt_idx" ON "ResearchRecord"("updatedAt");
