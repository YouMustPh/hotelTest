import crypto from "node:crypto";
import { prisma } from "../../db/prisma.js";
import { env } from "../../config/env.js";
import type { Prisma } from "../../generated/prisma/client.js";
import {
  mapHotelPageRequestToSupplier,
  mapSearchHotelsRequestToSupplier,
  mapSupplierDestinationsToInternal,
  mapSupplierHotelPageToInternal,
  mapSearchRequestToSupplier,
  mapSupplierHotelInfoToInternal,
  mapSupplierSearchToInternal,
} from "./mapper.js";
import { ratehawkClient } from "./client.js";
import { staticContentService } from "./static-content.js";
import type {
  DestinationLookupResponse,
  HotelContentResponse,
  HotelPageRequest,
  HotelPageResponse,
  SearchRequest,
  SearchResponse,
  StaticHotelLookupResponse,
  StaticRegionLookupResponse,
  StaticSyncMode,
  StaticSyncStatusResponse,
} from "../../types/api.js";

const hashQuery = (payload: SearchRequest): string =>
  crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");

const nowPlus = (seconds: number): Date =>
  new Date(Date.now() + seconds * 1000);

const toPrismaJson = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

const extractImageUrls = (raw: Record<string, unknown>): string[] => {
  const urls = new Set<string>();

  const images = Array.isArray(raw.images) ? raw.images : [];
  for (const image of images) {
    if (typeof image === "string" && image.length > 0) {
      urls.add(image);
      continue;
    }

    if (typeof image === "object" && image !== null) {
      const imageRecord = image as Record<string, unknown>;
      if (typeof imageRecord.url === "string" && imageRecord.url.length > 0) {
        urls.add(imageRecord.url);
      }
    }
  }

  const imagesExt = Array.isArray(raw.images_ext) ? raw.images_ext : [];
  for (const image of imagesExt) {
    if (typeof image === "object" && image !== null) {
      const imageRecord = image as Record<string, unknown>;
      if (typeof imageRecord.url === "string" && imageRecord.url.length > 0) {
        urls.add(imageRecord.url);
      }
    }
  }

  return [...urls];
};

const withStaticHotelPhotos = async (
  hotelId: string,
  content: HotelContentResponse,
): Promise<HotelContentResponse> => {
  if (content.photos.length > 0) {
    return content;
  }

  const staticRow = await prisma.staticHotel.findUnique({
    where: { hotelId },
    select: { payload: true },
  });

  if (
    !staticRow ||
    typeof staticRow.payload !== "object" ||
    !staticRow.payload
  ) {
    return content;
  }

  const staticPhotos = extractImageUrls(
    staticRow.payload as Record<string, unknown>,
  );

  if (!staticPhotos.length) {
    return content;
  }

  return {
    ...content,
    photos: staticPhotos,
  };
};

export const ratehawkService = {
  async lookupStaticHotels(
    query: string,
    limit = 15,
  ): Promise<StaticHotelLookupResponse> {
    return staticContentService.lookupHotels(query, limit);
  },

  async lookupStaticRegions(
    query: string,
    limit = 15,
  ): Promise<StaticRegionLookupResponse> {
    return staticContentService.lookupRegions(query, limit);
  },

  async triggerStaticSync(mode: StaticSyncMode): Promise<void> {
    await staticContentService.runSync(mode);
  },

  async getStaticSyncStatus(): Promise<StaticSyncStatusResponse> {
    return staticContentService.getSyncStatus();
  },

  async lookupDestinations(query: string): Promise<DestinationLookupResponse> {
    const supplierResponse = await ratehawkClient.suggestDestinations<unknown>({
      query,
      language: "en",
    });

    return mapSupplierDestinationsToInternal(supplierResponse);
  },

  async search(payload: SearchRequest): Promise<SearchResponse> {
    const queryHash = hashQuery(payload);

    const cached = await prisma.searchResultsCache.findUnique({
      where: { queryHash },
    });
    if (cached && cached.expiresAt > new Date()) {
      return staticContentService.enrichSearchResponse(
        cached.payload as SearchResponse,
      );
    }

    const requestLog = await prisma.searchRequest.create({
      data: {
        destinationId:
          payload.destinationId ?? payload.hotelIds?.[0] ?? "unknown",
        checkIn: new Date(payload.checkIn),
        checkOut: new Date(payload.checkOut),
        occupancy: payload.occupancies,
        nationality: payload.nationality ?? null,
        currency: payload.currency ?? null,
        status: "pending",
      },
    });

    const startedAt = Date.now();
    try {
      const supplierPayload =
        payload.searchMode === "hotels"
          ? mapSearchHotelsRequestToSupplier(payload)
          : mapSearchRequestToSupplier(payload);
      const supplierResponse =
        payload.searchMode === "hotels"
          ? await ratehawkClient.searchByHotels<unknown>(supplierPayload)
          : await ratehawkClient.searchByRegion<unknown>(supplierPayload);
      const mapped = await staticContentService.enrichSearchResponse(
        mapSupplierSearchToInternal(supplierResponse),
      );

      await prisma.searchResultsCache.upsert({
        where: { queryHash },
        create: {
          queryHash,
          requestId: requestLog.id,
          payload: toPrismaJson(mapped),
          expiresAt: nowPlus(env.RATEHAWK_RESULTS_CACHE_TTL_SEC),
        },
        update: {
          payload: toPrismaJson(mapped),
          expiresAt: nowPlus(env.RATEHAWK_RESULTS_CACHE_TTL_SEC),
        },
      });

      await prisma.searchRequest.update({
        where: { id: requestLog.id },
        data: {
          status: "success",
          latencyMs: Date.now() - startedAt,
        },
      });

      return mapped;
    } catch (error) {
      await prisma.searchRequest.update({
        where: { id: requestLog.id },
        data: {
          status: "failed",
          latencyMs: Date.now() - startedAt,
        },
      });
      throw error;
    }
  },

  async getHotelPage(payload: HotelPageRequest): Promise<HotelPageResponse> {
    const supplierPayload = mapHotelPageRequestToSupplier(payload);
    const supplierResponse =
      await ratehawkClient.searchHotelPage<unknown>(supplierPayload);

    return mapSupplierHotelPageToInternal(payload.hotelId, supplierResponse);
  },

  async getHotelContent(hotelId: string): Promise<HotelContentResponse> {
    const cached = await prisma.hotelContentCache.findUnique({
      where: { hotelId },
    });
    if (cached && cached.expiresAt > new Date()) {
      return withStaticHotelPhotos(
        hotelId,
        cached.payload as HotelContentResponse,
      );
    }

    const supplierResponse = await ratehawkClient.getHotelInfo<unknown>({
      id: hotelId,
      language: "en",
    });

    const mapped = await withStaticHotelPhotos(
      hotelId,
      mapSupplierHotelInfoToInternal(hotelId, supplierResponse),
    );

    await prisma.hotelContentCache.upsert({
      where: { hotelId },
      create: {
        hotelId,
        payload: toPrismaJson(mapped),
        expiresAt: nowPlus(env.RATEHAWK_CONTENT_CACHE_TTL_SEC),
      },
      update: {
        payload: toPrismaJson(mapped),
        expiresAt: nowPlus(env.RATEHAWK_CONTENT_CACHE_TTL_SEC),
      },
    });

    return mapped;
  },
};
