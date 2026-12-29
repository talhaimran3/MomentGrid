CREATE TABLE "StudioProject" (
  "id" TEXT PRIMARY KEY, "owner" TEXT NOT NULL, "document" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "StudioProject_owner_updatedAt_idx" ON "StudioProject"("owner", "updatedAt");
CREATE TABLE "StudioAsset" (
  "id" TEXT NOT NULL, "projectId" TEXT NOT NULL REFERENCES "StudioProject"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "mimeType" TEXT NOT NULL, "sizeBytes" INTEGER NOT NULL, PRIMARY KEY ("projectId", "id")
);
CREATE TABLE "StudioJob" (
  "id" TEXT PRIMARY KEY, "projectId" TEXT NOT NULL REFERENCES "StudioProject"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "kind" TEXT NOT NULL, "state" TEXT NOT NULL DEFAULT 'waiting', "progress" INTEGER NOT NULL DEFAULT 0,
  "result" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "StudioJob_projectId_createdAt_idx" ON "StudioJob"("projectId", "createdAt");
