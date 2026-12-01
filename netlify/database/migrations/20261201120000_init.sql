-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "phone" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Kisan',
    "language" TEXT NOT NULL DEFAULT 'hi',
    "state" TEXT NOT NULL DEFAULT 'Rajasthan',
    "district" TEXT NOT NULL DEFAULT 'Jaipur',
    "isGuest" BOOLEAN NOT NULL DEFAULT false,
    "onboarded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Crop" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameHi" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT '🌱',
    "season" TEXT NOT NULL,
    "targetN" DOUBLE PRECISION NOT NULL,
    "targetP" DOUBLE PRECISION NOT NULL,
    "targetK" DOUBLE PRECISION NOT NULL,
    "optimalPhMin" DOUBLE PRECISION NOT NULL,
    "optimalPhMax" DOUBLE PRECISION NOT NULL,
    "optimalMoistureMin" DOUBLE PRECISION NOT NULL,
    "optimalMoistureMax" DOUBLE PRECISION NOT NULL,
    "optimalTempMin" DOUBLE PRECISION NOT NULL,
    "optimalTempMax" DOUBLE PRECISION NOT NULL,
    "doseNPerAcre" DOUBLE PRECISION NOT NULL,
    "dosePPerAcre" DOUBLE PRECISION NOT NULL,
    "doseKPerAcre" DOUBLE PRECISION NOT NULL,
    "baselineYieldKgAcre" DOUBLE PRECISION NOT NULL,
    "cropPricePerKgInr" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Crop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Field" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "cropStage" TEXT NOT NULL DEFAULT 'vegetative',
    "areaAcres" DOUBLE PRECISION NOT NULL DEFAULT 2.0,
    "latitude" DOUBLE PRECISION NOT NULL DEFAULT 26.9124,
    "longitude" DOUBLE PRECISION NOT NULL DEFAULT 75.7873,
    "usualUreaKgAcre" DOUBLE PRECISION NOT NULL DEFAULT 65,
    "usualDapKgAcre" DOUBLE PRECISION NOT NULL DEFAULT 35,
    "usualMopKgAcre" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Field_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reading" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "nitrogen" DOUBLE PRECISION NOT NULL,
    "phosphorus" DOUBLE PRECISION NOT NULL,
    "potassium" DOUBLE PRECISION NOT NULL,
    "ph" DOUBLE PRECISION NOT NULL DEFAULT 6.8,
    "moisture" DOUBLE PRECISION NOT NULL DEFAULT 45,
    "temperature" DOUBLE PRECISION NOT NULL DEFAULT 26,
    "source" TEXT NOT NULL DEFAULT 'simulated',
    "anomalyFlag" BOOLEAN NOT NULL DEFAULT false,
    "anomalyNote" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recommendation" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "cropId" TEXT NOT NULL,
    "cropStage" TEXT NOT NULL,
    "ureaKgPerAcre" DOUBLE PRECISION NOT NULL,
    "dapKgPerAcre" DOUBLE PRECISION NOT NULL,
    "mopKgPerAcre" DOUBLE PRECISION NOT NULL,
    "sspKgPerAcre" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "moneySavedInr" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "yieldGainPct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "summaryEn" TEXT NOT NULL,
    "summaryHi" TEXT NOT NULL,
    "detailsJson" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fieldId" TEXT,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'warning',
    "titleEn" TEXT NOT NULL,
    "titleHi" TEXT NOT NULL,
    "messageEn" TEXT NOT NULL,
    "messageHi" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feedback" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recommendationId" TEXT,
    "rating" INTEGER NOT NULL,
    "workedLater" BOOLEAN,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'ESP32-RS485-NPK',
    "apiKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSeenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE INDEX "Reading_fieldId_recordedAt_idx" ON "Reading"("fieldId", "recordedAt");

-- CreateIndex
CREATE INDEX "Recommendation_fieldId_createdAt_idx" ON "Recommendation"("fieldId", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_userId_createdAt_idx" ON "Alert"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Device_apiKey_key" ON "Device"("apiKey");

-- AddForeignKey
ALTER TABLE "Field" ADD CONSTRAINT "Field_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Field" ADD CONSTRAINT "Field_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reading" ADD CONSTRAINT "Reading_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "Field"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommendation" ADD CONSTRAINT "Recommendation_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "Field"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "Field"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "Recommendation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "Field"("id") ON DELETE CASCADE ON UPDATE CASCADE;
