CREATE TABLE "ContentPlan" (
    "id" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "script" TEXT NOT NULL,
    "sources" JSONB NOT NULL,
    "dueAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContentPlan_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ContentPlan_owner_updatedAt_idx" ON "ContentPlan"("owner", "updatedAt");
