CREATE TABLE "DiscoveryQuota" (
  "day" TEXT NOT NULL PRIMARY KEY,
  "requests" INTEGER NOT NULL DEFAULT 0,
  "lastStatus" TEXT,
  "checkedAt" TIMESTAMP(3)
);

CREATE TABLE "DiscoverySnapshot" (
  "owner" TEXT NOT NULL,
  "videoId" TEXT NOT NULL,
  "checkedAt" TIMESTAMP(3) NOT NULL,
  "views" TEXT NOT NULL,
  "likes" TEXT,
  "comments" TEXT,
  PRIMARY KEY ("owner", "videoId", "checkedAt")
);
CREATE INDEX "DiscoverySnapshot_checkedAt_idx" ON "DiscoverySnapshot"("checkedAt");
