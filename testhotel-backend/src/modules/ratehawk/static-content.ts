import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import readline from "node:readline";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { env } from "../../config/env.js";
import { prisma } from "../../db/prisma.js";
import { ApiError } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type {
  SearchResponse,
  StaticHotelLookupResponse,
  StaticRegionLookupResponse,
  StaticSyncMode,
  StaticSyncStatusResponse,
} from "../../types/api.js";
import { ratehawkClient } from "./client.js";

const syncStateKeyByMode: Record<StaticSyncMode, string> = {
  full: "hotels_full",
  incremental: "hotels_incremental",
  regions: "regions_full",
};

let syncRunning = false;

const toPrismaJson = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

const toNumber = (value: unknown): number | undefined => {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
};

const parseDumpMeta = (
  raw: unknown,
): { url: string; lastUpdate: string | undefined } => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const data =
    typeof asRecord.data === "object" && asRecord.data !== null
      ? (asRecord.data as Record<string, unknown>)
      : asRecord;

  const url =
    (typeof data.url === "string" && data.url) ||
    (typeof data.download_url === "string" && data.download_url) ||
    (typeof data.file_url === "string" && data.file_url) ||
    (typeof asRecord.url === "string" && asRecord.url) ||
    "";

  if (!url) {
    throw new ApiError(
      "Supplier dump response does not contain a valid URL",
      502,
      "supplier_dump_invalid_response",
      raw,
    );
  }

  const lastUpdate =
    (typeof data.last_update === "string" && data.last_update) ||
    (typeof asRecord.last_update === "string" && asRecord.last_update) ||
    undefined;

  return { url, lastUpdate };
};

const zstdMagic = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);
const gzipMagic = Buffer.from([0x1f, 0x8b]);

type CompressionType = "zstd" | "gzip" | "none";

const buildTempPaths = (prefix: string) => {
  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const base = join(tmpdir(), `ratehawk-${prefix}-${stamp}`);
  return {
    archivePath: `${base}.archive`,
    extractedPath: `${base}.jsonl`,
  };
};

const detectCompressionType = async (
  archivePath: string,
): Promise<CompressionType> => {
  const file = await fs.open(archivePath, "r");
  try {
    const header = Buffer.alloc(4);
    await file.read(header, 0, 4, 0);

    if (header.subarray(0, 4).equals(zstdMagic)) {
      return "zstd";
    }
    if (header.subarray(0, 2).equals(gzipMagic)) {
      return "gzip";
    }

    return "none";
  } finally {
    await file.close();
  }
};

const decompressZstdArchive = async (
  archivePath: string,
  extractedPath: string,
): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    const extractor = spawn("zstd", ["-d", "-f", "-c", archivePath]);
    const output = createWriteStream(extractedPath);

    extractor.stdout.pipe(output);

    extractor.on("error", (error) => {
      reject(
        new ApiError(
          "zstd binary not available for dump decompression",
          500,
          "static_dump_decompressor_missing",
          error,
        ),
      );
    });

    output.on("error", reject);

    extractor.on("close", (code) => {
      if (code !== 0) {
        reject(
          new ApiError(
            "zstd decompression failed",
            500,
            "static_dump_decompress_failed",
            { archivePath, code },
          ),
        );
        return;
      }

      resolve();
    });
  });
};

const decompressArchive = async (
  archivePath: string,
  extractedPath: string,
): Promise<string> => {
  const compressionType = await detectCompressionType(archivePath);

  if (compressionType === "zstd") {
    await decompressZstdArchive(archivePath, extractedPath);
    return extractedPath;
  }

  if (compressionType === "gzip") {
    await pipeline(
      createReadStream(archivePath),
      createGunzip(),
      createWriteStream(extractedPath),
    );
    return extractedPath;
  }

  return archivePath;
};

const iterateDumpRows = async (
  filePath: string,
  onRow: (row: Record<string, unknown>) => Promise<void>,
) => {
  const reader = readline.createInterface({
    input: createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });

  for await (const line of reader) {
    const trimmed = line.endsWith("\r") ? line.slice(0, -1) : line;
    if (!trimmed) {
      continue;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }

    if (typeof parsed === "object" && parsed !== null) {
      await onRow(parsed as Record<string, unknown>);
    }
  }
};

const cleanupTempFiles = async (...paths: string[]) => {
  await Promise.allSettled(paths.map((path) => fs.unlink(path)));
};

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

const normalizeHotel = (raw: Record<string, unknown>) => {
  const id = raw.id ?? raw.hotel_id ?? raw.hid;
  const name = raw.name;
  if (
    (typeof id !== "string" && typeof id !== "number") ||
    String(id).length === 0 ||
    typeof name !== "string"
  ) {
    return null;
  }

  const regionObj =
    typeof raw.region === "object" && raw.region !== null
      ? (raw.region as Record<string, unknown>)
      : null;
  const countryObj =
    typeof raw.country === "object" && raw.country !== null
      ? (raw.country as Record<string, unknown>)
      : null;

  const regionId =
    (typeof raw.region_id === "string" && raw.region_id) ||
    (typeof regionObj?.id === "string" && regionObj.id) ||
    undefined;

  const regionName =
    (typeof raw.region_name === "string" && raw.region_name) ||
    (typeof raw.region === "string" && raw.region) ||
    (typeof regionObj?.name === "string" && regionObj.name) ||
    undefined;

  const countryCode =
    (typeof raw.country_code === "string" && raw.country_code) ||
    (typeof raw.country === "string" && raw.country) ||
    (typeof countryObj?.code === "string" && countryObj.code) ||
    undefined;

  const imageUrls = extractImageUrls(raw);

  return {
    hotelId: String(id),
    hid:
      typeof raw.hid === "string"
        ? raw.hid
        : typeof raw.hid === "number"
          ? String(raw.hid)
          : undefined,
    name,
    regionId,
    regionName,
    countryCode,
    stars: toNumber(raw.stars),
    primaryImageUrl: imageUrls[0],
    payload: raw,
  };
};

const normalizeRegion = (raw: Record<string, unknown>) => {
  const regionId = raw.id ?? raw.region_id ?? raw.code;
  const name = raw.name ?? raw.full_name ?? raw.label;
  if (
    (typeof regionId !== "string" && typeof regionId !== "number") ||
    typeof name !== "string"
  ) {
    return null;
  }

  return {
    regionId: String(regionId),
    name,
    type: typeof raw.type === "string" ? raw.type : undefined,
    parentId:
      typeof raw.parent_id === "string"
        ? raw.parent_id
        : typeof raw.parent_id === "number"
          ? String(raw.parent_id)
          : undefined,
    countryCode:
      typeof raw.country_code === "string"
        ? raw.country_code
        : typeof raw.country === "string"
          ? raw.country
          : undefined,
    payload: raw,
  };
};

const upsertSyncStarted = async (key: string, lastUpdate?: string) => {
  const updateData = {
    ...(lastUpdate ? { lastUpdate } : {}),
    lastStartedAt: new Date(),
    lastStatus: "running",
    lastError: null,
  };

  await prisma.staticSyncState.upsert({
    where: { key },
    create: {
      key,
      lastUpdate: lastUpdate ?? null,
      lastStartedAt: new Date(),
      lastStatus: "running",
      lastError: null,
      recordsProcessed: 0,
    },
    update: updateData,
  });
};

const upsertSyncDone = async (key: string, recordsProcessed: number) => {
  await prisma.staticSyncState.upsert({
    where: { key },
    create: {
      key,
      lastSyncedAt: new Date(),
      lastStatus: "success",
      lastError: null,
      recordsProcessed,
    },
    update: {
      lastSyncedAt: new Date(),
      lastStatus: "success",
      lastError: null,
      recordsProcessed,
    },
  });
};

const upsertSyncError = async (key: string, error: unknown) => {
  await prisma.staticSyncState.upsert({
    where: { key },
    create: {
      key,
      lastStatus: "failed",
      lastError: error instanceof Error ? error.message : String(error),
    },
    update: {
      lastStatus: "failed",
      lastError: error instanceof Error ? error.message : String(error),
    },
  });
};

const runHotelsSync = async (mode: "full" | "incremental"): Promise<number> => {
  const dumpResponse =
    mode === "full"
      ? await ratehawkClient.getHotelDump<unknown>({ language: "en" })
      : await ratehawkClient.getHotelIncrementalDump<unknown>({
          language: "en",
        });

  const key = syncStateKeyByMode[mode];
  const { url, lastUpdate } = parseDumpMeta(dumpResponse);
  await upsertSyncStarted(key, lastUpdate);

  const { archivePath, extractedPath } = buildTempPaths(`hotels-${mode}`);
  let recordsProcessed = 0;

  try {
    await ratehawkClient.downloadDumpToFile(url, archivePath);
    const readablePath = await decompressArchive(archivePath, extractedPath);

    await iterateDumpRows(readablePath, async (raw) => {
      const row = normalizeHotel(raw);
      if (!row) {
        return;
      }

      await prisma.staticHotel.upsert({
        where: { hotelId: row.hotelId },
        create: {
          hotelId: row.hotelId,
          hid: row.hid ?? null,
          name: row.name,
          regionId: row.regionId ?? null,
          regionName: row.regionName ?? null,
          countryCode: row.countryCode ?? null,
          stars: row.stars ?? null,
          payload: toPrismaJson(row.payload),
        },
        update: {
          hid: row.hid ?? null,
          name: row.name,
          regionId: row.regionId ?? null,
          regionName: row.regionName ?? null,
          countryCode: row.countryCode ?? null,
          stars: row.stars ?? null,
          payload: toPrismaJson(row.payload),
        },
      });
      recordsProcessed += 1;
    });
  } finally {
    await cleanupTempFiles(archivePath, extractedPath);
  }

  await upsertSyncDone(key, recordsProcessed);
  return recordsProcessed;
};

const runRegionsSync = async (): Promise<number> => {
  const dumpResponse = await ratehawkClient.getRegionsDump<unknown>({
    language: "en",
  });
  const key = syncStateKeyByMode.regions;
  const { url, lastUpdate } = parseDumpMeta(dumpResponse);
  await upsertSyncStarted(key, lastUpdate);

  const { archivePath, extractedPath } = buildTempPaths("regions");
  let recordsProcessed = 0;

  try {
    await ratehawkClient.downloadDumpToFile(url, archivePath);
    const readablePath = await decompressArchive(archivePath, extractedPath);

    await iterateDumpRows(readablePath, async (raw) => {
      const row = normalizeRegion(raw);
      if (!row) {
        return;
      }

      await prisma.staticRegion.upsert({
        where: { regionId: row.regionId },
        create: {
          regionId: row.regionId,
          name: row.name,
          type: row.type ?? null,
          parentId: row.parentId ?? null,
          countryCode: row.countryCode ?? null,
          payload: toPrismaJson(row.payload),
        },
        update: {
          name: row.name,
          type: row.type ?? null,
          parentId: row.parentId ?? null,
          countryCode: row.countryCode ?? null,
          payload: toPrismaJson(row.payload),
        },
      });
      recordsProcessed += 1;
    });
  } finally {
    await cleanupTempFiles(archivePath, extractedPath);
  }

  await upsertSyncDone(key, recordsProcessed);
  return recordsProcessed;
};

export const staticContentService = {
  isSyncRunning(): boolean {
    return syncRunning;
  },

  async runSync(mode: StaticSyncMode): Promise<void> {
    if (syncRunning) {
      throw new ApiError(
        "Static sync is already running",
        409,
        "static_sync_busy",
      );
    }

    syncRunning = true;
    try {
      if (mode === "regions") {
        await runRegionsSync();
      } else {
        await runHotelsSync(mode);
      }
    } catch (error) {
      const key = syncStateKeyByMode[mode];
      await upsertSyncError(key, error);
      throw error;
    } finally {
      syncRunning = false;
    }
  },

  async lookupHotels(
    query: string,
    limit = 15,
  ): Promise<StaticHotelLookupResponse> {
    const rows = await prisma.staticHotel.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { hotelId: { contains: query, mode: "insensitive" } },
          { hid: { contains: query, mode: "insensitive" } },
          { regionName: { contains: query, mode: "insensitive" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
    });

    return {
      items: rows.map((row) => ({
        ...(typeof row.payload === "object" &&
          row.payload !== null &&
          (() => {
            const imageUrls = extractImageUrls(
              row.payload as Record<string, unknown>,
            );
            return {
              imageUrls,
              primaryImageUrl: imageUrls[0],
            };
          })()),
        hotelId: row.hotelId,
        hid: row.hid ?? undefined,
        name: row.name,
        regionId: row.regionId ?? undefined,
        regionName: row.regionName ?? undefined,
        countryCode: row.countryCode ?? undefined,
        stars: row.stars ?? undefined,
      })),
      total: rows.length,
    };
  },

  async lookupRegions(
    query: string,
    limit = 15,
  ): Promise<StaticRegionLookupResponse> {
    const rows = await prisma.staticRegion.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { regionId: { contains: query, mode: "insensitive" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
    });

    return {
      items: rows.map((row) => ({
        regionId: row.regionId,
        name: row.name,
        type: row.type ?? undefined,
        parentId: row.parentId ?? undefined,
        countryCode: row.countryCode ?? undefined,
      })),
      total: rows.length,
    };
  },

  async getSyncStatus(): Promise<StaticSyncStatusResponse> {
    const rows = await prisma.staticSyncState.findMany({
      orderBy: { updatedAt: "desc" },
    });

    return {
      running: syncRunning,
      items: rows.map((row) => ({
        key: row.key,
        lastUpdate: row.lastUpdate ?? undefined,
        lastSyncedAt: row.lastSyncedAt?.toISOString(),
        lastStartedAt: row.lastStartedAt?.toISOString(),
        lastStatus: row.lastStatus ?? undefined,
        lastError: row.lastError ?? undefined,
        recordsProcessed: row.recordsProcessed,
      })),
    };
  },

  async enrichSearchResponse(
    response: SearchResponse,
  ): Promise<SearchResponse> {
    const ids = [...new Set(response.hotels.map((hotel) => hotel.hotelId))];
    if (ids.length === 0) {
      return response;
    }

    const staticRows = await prisma.staticHotel.findMany({
      where: { hotelId: { in: ids } },
    });
    if (staticRows.length === 0) {
      return response;
    }

    const byId = new Map(staticRows.map((row) => [row.hotelId, row]));
    return {
      ...response,
      hotels: response.hotels.map((hotel) => {
        const matched = byId.get(hotel.hotelId);
        if (!matched) {
          return hotel;
        }

        const imageUrls =
          typeof matched.payload === "object" && matched.payload !== null
            ? extractImageUrls(matched.payload as Record<string, unknown>)
            : [];

        return {
          ...hotel,
          hotelName:
            !hotel.hotelName || hotel.hotelName === "Unknown hotel"
              ? matched.name
              : hotel.hotelName,
          regionName: hotel.regionName ?? matched.regionName ?? undefined,
          stars: hotel.stars ?? matched.stars ?? undefined,
          imageUrls: hotel.imageUrls ?? imageUrls,
          primaryImageUrl: hotel.primaryImageUrl ?? imageUrls[0],
        };
      }),
    };
  },
};

const scheduleSafeSync = (mode: StaticSyncMode) => {
  staticContentService.runSync(mode).catch((error) => {
    logger.error({ error, mode }, "Static sync job failed");
  });
};

const bootstrapStaticContentIfEmpty = () => {
  void (async () => {
    try {
      const [hotelsCount, regionsCount] = await Promise.all([
        prisma.staticHotel.count(),
        prisma.staticRegion.count(),
      ]);

      if (hotelsCount === 0) {
        logger.info(
          "Static hotels table is empty, running bootstrap full sync",
        );
        await staticContentService.runSync("full");
      }

      if (regionsCount === 0) {
        logger.info(
          "Static regions table is empty, running bootstrap regions sync",
        );
        await staticContentService.runSync("regions");
      }
    } catch (error) {
      logger.error({ error }, "Static bootstrap sync failed");
    }
  })();
};

export const startStaticContentScheduler = (): void => {
  if (!env.RATEHAWK_STATIC_SYNC_ENABLED) {
    logger.info("Static content scheduler disabled by environment");
    return;
  }

  bootstrapStaticContentIfEmpty();

  setInterval(
    () => scheduleSafeSync("incremental"),
    env.RATEHAWK_STATIC_INCREMENTAL_SYNC_INTERVAL_MIN * 60 * 1000,
  );
  setInterval(
    () => scheduleSafeSync("full"),
    env.RATEHAWK_STATIC_FULL_SYNC_INTERVAL_MIN * 60 * 1000,
  );
  setInterval(
    () => scheduleSafeSync("regions"),
    env.RATEHAWK_STATIC_REGION_SYNC_INTERVAL_MIN * 60 * 1000,
  );

  logger.info(
    {
      incrementalMinutes: env.RATEHAWK_STATIC_INCREMENTAL_SYNC_INTERVAL_MIN,
      fullMinutes: env.RATEHAWK_STATIC_FULL_SYNC_INTERVAL_MIN,
      regionsMinutes: env.RATEHAWK_STATIC_REGION_SYNC_INTERVAL_MIN,
    },
    "Static content scheduler started",
  );
};
