-- CreateTable
CREATE TABLE "search_requests" (
    "id" TEXT NOT NULL,
    "destinationId" TEXT NOT NULL,
    "checkIn" TIMESTAMP(3) NOT NULL,
    "checkOut" TIMESTAMP(3) NOT NULL,
    "occupancy" JSONB NOT NULL,
    "nationality" TEXT,
    "currency" TEXT,
    "status" TEXT NOT NULL,
    "latencyMs" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_results_cache" (
    "id" TEXT NOT NULL,
    "queryHash" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_results_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_content_cache" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_content_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_hotels_map" (
    "id" TEXT NOT NULL,
    "supplierHotelId" TEXT NOT NULL,
    "internalHotelId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplier_hotels_map_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "search_results_cache_queryHash_key" ON "search_results_cache"("queryHash");

-- CreateIndex
CREATE INDEX "search_results_cache_expiresAt_idx" ON "search_results_cache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_content_cache_hotelId_key" ON "hotel_content_cache"("hotelId");

-- CreateIndex
CREATE INDEX "hotel_content_cache_expiresAt_idx" ON "hotel_content_cache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_hotels_map_supplierHotelId_key" ON "supplier_hotels_map"("supplierHotelId");

-- AddForeignKey
ALTER TABLE "search_results_cache" ADD CONSTRAINT "search_results_cache_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "search_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
