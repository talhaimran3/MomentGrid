ALTER TABLE "AiUsageEvent" ADD COLUMN "latencyMs" INTEGER;
ALTER TABLE "AiUsageEvent" ADD COLUMN "finishedAt" TIMESTAMP(3);
CREATE INDEX "AiUsageEvent_task_provider_model_createdAt_idx" ON "AiUsageEvent"("task", "provider", "model", "createdAt");
