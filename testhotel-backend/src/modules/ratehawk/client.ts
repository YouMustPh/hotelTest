import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { env } from "../../config/env.js";
import { ApiError } from "../../lib/errors.js";

type RequestBody = Record<string, unknown>;

const buildAuthHeader = (): string => {
  const encoded = Buffer.from(
    `${env.RATEHAWK_KEY_ID}:${env.RATEHAWK_API_KEY}`,
  ).toString("base64");
  return `Basic ${encoded}`;
};

const request = async <T>(path: string, body: RequestBody): Promise<T> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.RATEHAWK_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.RATEHAWK_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: buildAuthHeader(),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new ApiError(
        "RateHawk API request failed",
        response.status,
        "supplier_error",
        {
          path,
          body,
          response: text,
        },
      );
    }
    const data = (await response.json()) as T;
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError("RateHawk request timed out", 504, "supplier_timeout");
    }

    throw new ApiError(
      "RateHawk request failed",
      502,
      "supplier_unavailable",
      error,
    );
  } finally {
    clearTimeout(timeout);
  }
};

export const ratehawkClient = {
  getHotelDump: <T>(payload: RequestBody) =>
    request<T>("/hotel/info/dump/", payload),
  getHotelIncrementalDump: <T>(payload: RequestBody) =>
    request<T>("/hotel/info/incremental_dump/", payload),
  getRegionsDump: <T>(payload: RequestBody) =>
    request<T>("/region/dump/", payload),
  searchByRegion: <T>(payload: RequestBody) =>
    request<T>("/search/serp/region/", payload),
  searchByHotels: <T>(payload: RequestBody) =>
    request<T>("/search/serp/hotels/", payload),
  searchHotelPage: <T>(payload: RequestBody) =>
    request<T>("/search/hp/", payload),
  prebookFromHotelPage: <T>(payload: RequestBody) =>
    request<T>("/hotel/prebook/", payload),
  createBookingProcess: <T>(payload: RequestBody) =>
    request<T>("/hotel/order/booking/form/", payload),
  startBookingProcess: <T>(payload: RequestBody) =>
    request<T>("/hotel/order/booking/finish/", payload),
  checkBookingProcessStatus: <T>(payload: RequestBody) =>
    request<T>("/hotel/order/booking/finish/status/", payload),
  getHotelInfo: <T>(payload: RequestBody) =>
    request<T>("/hotel/info/", payload),
  suggestDestinations: <T>(payload: RequestBody) =>
    request<T>("/search/multicomplete/", payload),
  downloadDumpToFile: async (url: string, filePath: string): Promise<void> => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new ApiError(
        "RateHawk dump download failed",
        response.status,
        "supplier_dump_download_failed",
        { url },
      );
    }

    if (!response.body) {
      throw new ApiError(
        "RateHawk dump response body is empty",
        502,
        "supplier_dump_download_empty",
        { url },
      );
    }

    await pipeline(
      Readable.fromWeb(response.body as any),
      createWriteStream(filePath),
    );
  },
};
