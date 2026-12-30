ALTER TABLE "AiChatMessage"
ADD COLUMN "action" JSONB;

CREATE TABLE "AssistantNotification" (
  "id" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "severity" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "dedupeKey" TEXT NOT NULL,
  "resourceId" TEXT,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AssistantNotification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AssistantNotification_owner_dedupeKey_key"
ON "AssistantNotification"("owner", "dedupeKey");

CREATE INDEX "AssistantNotification_owner_readAt_createdAt_idx"
ON "AssistantNotification"("owner", "readAt", "createdAt");

CREATE TABLE "AiActionApproval" (
  "id" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "threadId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "jobId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "confirmedAt" TIMESTAMP(3),
  "resultJobId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiActionApproval_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AiActionApproval_owner_status_expiresAt_idx"
ON "AiActionApproval"("owner", "status", "expiresAt");
