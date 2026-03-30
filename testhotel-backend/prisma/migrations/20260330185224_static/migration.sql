-- CreateTable
CREATE TABLE "static_hotels" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "hid" TEXT,
    "name" TEXT NOT NULL,
    "regionId" TEXT,
    "regionName" TEXT,
    "countryCode" TEXT,
    "stars" DOUBLE PRECISION,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "static_hotels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "static_regions" (
    "id" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT,
    "parentId" TEXT,
    "countryCode" TEXT,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "static_regions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "static_sync_state" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "lastUpdate" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "lastStartedAt" TIMESTAMP(3),
    "lastStatus" TEXT,
    "lastError" TEXT,
    "recordsProcessed" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "static_sync_state_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "static_hotels_hotelId_key" ON "static_hotels"("hotelId");

-- CreateIndex
CREATE INDEX "static_hotels_hid_idx" ON "static_hotels"("hid");

-- CreateIndex
CREATE INDEX "static_hotels_name_idx" ON "static_hotels"("name");

-- CreateIndex
CREATE INDEX "static_hotels_regionId_idx" ON "static_hotels"("regionId");

-- CreateIndex
CREATE INDEX "static_hotels_regionName_idx" ON "static_hotels"("regionName");

-- CreateIndex
CREATE UNIQUE INDEX "static_regions_regionId_key" ON "static_regions"("regionId");

-- CreateIndex
CREATE INDEX "static_regions_name_idx" ON "static_regions"("name");

-- CreateIndex
CREATE INDEX "static_regions_type_idx" ON "static_regions"("type");

-- CreateIndex
CREATE INDEX "static_regions_parentId_idx" ON "static_regions"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "static_sync_state_key_key" ON "static_sync_state"("key");
