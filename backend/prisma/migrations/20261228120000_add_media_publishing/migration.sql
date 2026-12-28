CREATE TYPE "MediaSourceType" AS ENUM ('UPLOAD', 'GENERATED');
CREATE TYPE "MediaAssetStatus" AS ENUM ('UPLOADING', 'READY', 'FAILED');
CREATE TYPE "PublishingStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'QUEUED', 'UPLOADING', 'PUBLISHED', 'FAILED');
CREATE TYPE "YoutubePrivacyStatus" AS ENUM ('PRIVATE', 'UNLISTED', 'PUBLIC');

CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "sourceType" "MediaSourceType" NOT NULL DEFAULT 'UPLOAD',
    "status" "MediaAssetStatus" NOT NULL DEFAULT 'UPLOADING',
    "originalFileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sourceReference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublishingJob" (
    "id" TEXT NOT NULL,
    "mediaAssetId" TEXT NOT NULL,
    "status" "PublishingStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "privacyStatus" "YoutubePrivacyStatus" NOT NULL DEFAULT 'PRIVATE',
    "youtubeVideoId" TEXT,
    "youtubeUrl" TEXT,
    "errorMessage" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PublishingJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublishingReceipt" (
    "id" TEXT NOT NULL,
    "publishingJobId" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'youtube',
    "platformVideoId" TEXT NOT NULL,
    "platformUrl" TEXT NOT NULL,
    "privacyStatus" "YoutubePrivacyStatus" NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "responseJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PublishingReceipt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");
CREATE INDEX "MediaAsset_status_createdAt_idx" ON "MediaAsset"("status", "createdAt");
CREATE INDEX "MediaAsset_sourceType_createdAt_idx" ON "MediaAsset"("sourceType", "createdAt");
CREATE UNIQUE INDEX "PublishingJob_youtubeVideoId_key" ON "PublishingJob"("youtubeVideoId");
CREATE INDEX "PublishingJob_status_createdAt_idx" ON "PublishingJob"("status", "createdAt");
CREATE INDEX "PublishingJob_mediaAssetId_createdAt_idx" ON "PublishingJob"("mediaAssetId", "createdAt");
CREATE UNIQUE INDEX "PublishingReceipt_publishingJobId_key" ON "PublishingReceipt"("publishingJobId");

ALTER TABLE "PublishingJob"
ADD CONSTRAINT "PublishingJob_mediaAssetId_fkey"
FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PublishingReceipt"
ADD CONSTRAINT "PublishingReceipt_publishingJobId_fkey"
FOREIGN KEY ("publishingJobId") REFERENCES "PublishingJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
