-- Preserve legacy PyTorch selection and label existing vectors.
ALTER TABLE "KnowledgeSettings" ADD COLUMN "embeddingProvider" TEXT NOT NULL DEFAULT 'pytorch';
ALTER TABLE "KnowledgeSettings" ALTER COLUMN "embeddingProvider" SET DEFAULT 'onnx';
ALTER TABLE "KnowledgeChunk" ADD COLUMN "embeddingProvider" TEXT;
UPDATE "KnowledgeChunk" SET "embeddingProvider" = 'pytorch' WHERE embedding IS NOT NULL;
