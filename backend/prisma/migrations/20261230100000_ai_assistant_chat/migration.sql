CREATE TABLE "AiChatThread" (
  "id" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "consentedAt" TIMESTAMP(3),
  "consentedProvider" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AiChatThread_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AiChatMessage" (
  "id" TEXT NOT NULL,
  "threadId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "tools" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiChatMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AiChatThread_owner_updatedAt_idx" ON "AiChatThread"("owner", "updatedAt");
CREATE INDEX "AiChatMessage_threadId_createdAt_idx" ON "AiChatMessage"("threadId", "createdAt");

ALTER TABLE "AiChatMessage"
ADD CONSTRAINT "AiChatMessage_threadId_fkey"
FOREIGN KEY ("threadId") REFERENCES "AiChatThread"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
