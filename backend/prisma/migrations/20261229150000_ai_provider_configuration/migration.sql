CREATE TABLE "AiProviderConfiguration" (
    "id" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "encryptedKey" TEXT,
    "confirmedOn" TEXT,
    "confirmedFingerprint" TEXT,
    "revision" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiProviderConfiguration_pkey" PRIMARY KEY ("id")
);
