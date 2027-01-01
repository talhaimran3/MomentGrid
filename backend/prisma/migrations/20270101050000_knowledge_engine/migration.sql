CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE "AiChatMessage" ADD COLUMN "sources" JSONB;

CREATE TABLE "KnowledgeSettings" (
  "owner" TEXT PRIMARY KEY,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "repository" BOOLEAN NOT NULL DEFAULT true,
  "uploads" BOOLEAN NOT NULL DEFAULT true,
  "activity" BOOLEAN NOT NULL DEFAULT true,
  "memory" BOOLEAN NOT NULL DEFAULT true,
  "shareContext" BOOLEAN NOT NULL DEFAULT false,
  "allowRefresh" BOOLEAN NOT NULL DEFAULT false,
  "dailyRefresh" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "KnowledgeDocument" (
  "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "kind" TEXT NOT NULL,
  "title" TEXT NOT NULL, "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "KnowledgeDocument_owner_updatedAt_idx" ON "KnowledgeDocument"("owner", "updatedAt");

CREATE TABLE "KnowledgeChunk" (
  "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "sourceId" TEXT NOT NULL,
  "kind" TEXT NOT NULL, "title" TEXT NOT NULL, "sourceRef" TEXT NOT NULL,
  "part" INTEGER NOT NULL, "text" TEXT NOT NULL,
  "indexedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "embedding" vector(384)
);
CREATE INDEX "KnowledgeChunk_owner_kind_idx" ON "KnowledgeChunk"("owner", "kind");
CREATE INDEX "KnowledgeChunk_owner_sourceId_idx" ON "KnowledgeChunk"("owner", "sourceId");
CREATE INDEX "KnowledgeChunk_text_fts_idx" ON "KnowledgeChunk" USING GIN (to_tsvector('english', "text"));

CREATE TABLE "KnowledgeRun" (
  "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "state" TEXT NOT NULL DEFAULT 'waiting',
  "progress" INTEGER NOT NULL DEFAULT 0, "result" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "KnowledgeRun_owner_createdAt_idx" ON "KnowledgeRun"("owner", "createdAt");
CREATE UNIQUE INDEX "KnowledgeRun_one_active_owner" ON "KnowledgeRun"("owner")
  WHERE "state" IN ('waiting','active');

CREATE TABLE "KnowledgeEvent" (
  "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "area" TEXT NOT NULL,
  "route" TEXT NOT NULL, "method" TEXT NOT NULL, "status" INTEGER NOT NULL,
  "occurrences" INTEGER NOT NULL DEFAULT 1, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "KnowledgeEvent_owner_createdAt_idx" ON "KnowledgeEvent"("owner", "createdAt");
