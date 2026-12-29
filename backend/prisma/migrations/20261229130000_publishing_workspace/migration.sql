ALTER TABLE "PublishingJob"
  ADD COLUMN "owner" TEXT,
  ADD COLUMN "channelId" TEXT,
  ADD COLUMN "scheduledAt" TIMESTAMP(3),
  ADD COLUMN "hashtags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "categoryId" TEXT NOT NULL DEFAULT '22',
  ADD COLUMN "madeForKids" BOOLEAN,
  ADD COLUMN "containsSyntheticMedia" BOOLEAN,
  ADD COLUMN "thumbnailKey" TEXT,
  ADD COLUMN "analysisQueueId" TEXT,
  ADD COLUMN "lastAttemptAt" TIMESTAMP(3),
  ADD COLUMN "analysisState" TEXT NOT NULL DEFAULT 'idle',
  ADD COLUMN "analysis" JSONB,
  ADD COLUMN "analysisError" TEXT,
  ADD COLUMN "uploadWarning" TEXT;
CREATE UNIQUE INDEX "PublishingJob_owner_mediaAssetId_key" ON "PublishingJob"("owner","mediaAssetId");
