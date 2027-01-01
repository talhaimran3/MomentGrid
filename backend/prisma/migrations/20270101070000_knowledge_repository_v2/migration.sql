-- Additive metadata: legacy vectors remain valid until the next refresh.
ALTER TABLE "KnowledgeChunk"
  ADD COLUMN "blobHash" TEXT,
  ADD COLUMN "lineStart" INTEGER,
  ADD COLUMN "lineEnd" INTEGER,
  ADD COLUMN "symbols" TEXT;
