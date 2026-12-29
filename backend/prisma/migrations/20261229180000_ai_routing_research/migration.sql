ALTER TABLE "PublishingJob" ADD COLUMN "analysisAttempts" JSONB;
CREATE TABLE "AiRoutingPolicy" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "chain" JSONB NOT NULL,
  "providerLimits" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "AiUsageEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "runId" TEXT NOT NULL,
  "task" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "reason" TEXT,
  "inputTokens" INTEGER,
  "outputTokens" INTEGER,
  "totalTokens" INTEGER,
  "quota" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AiUsageEvent_createdAt_provider_model_idx" ON "AiUsageEvent"("createdAt", "provider", "model");
CREATE INDEX "AiUsageEvent_runId_createdAt_idx" ON "AiUsageEvent"("runId", "createdAt");
CREATE TABLE "ResearchRun" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "owner" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "result" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "ResearchRun_owner_createdAt_idx" ON "ResearchRun"("owner", "createdAt");
CREATE UNIQUE INDEX "ResearchRun_one_active_per_owner" ON "ResearchRun"("owner") WHERE "status" IN ('queued','running');
