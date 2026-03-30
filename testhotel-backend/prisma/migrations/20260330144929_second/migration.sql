-- CreateTable
CREATE TABLE "static_hotels" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "regionName" TEXT,
    "countryCode" TEXT,
    "stars" DOUBLE PRECISION,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "static_hotels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "static_hotels_hotelId_key" ON "static_hotels"("hotelId");

-- CreateIndex
CREATE INDEX "static_hotels_name_idx" ON "static_hotels"("name");

-- CreateIndex
CREATE INDEX "static_hotels_regionName_idx" ON "static_hotels"("regionName");
