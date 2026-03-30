import { z } from "zod";

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default("http://localhost:3001"),
});

const env = envSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
});

const occupancySchema = z.object({
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0).max(17)).optional(),
});

export const searchPayloadSchema = z
  .object({
    searchMode: z.enum(["region", "hotels"]).default("region"),
    destinationId: z.string().min(1).optional(),
    hotelIds: z.array(z.string().min(1)).min(1).optional(),
    checkIn: z.string().date(),
    checkOut: z.string().date(),
    occupancies: z.array(occupancySchema).min(1),
    nationality: z.string().length(2).optional(),
    currency: z.string().length(3).optional(),
    limit: z.number().int().positive().optional(),
    offset: z.number().int().min(0).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.searchMode === "region" && !value.destinationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationId"],
        message: "destinationId is required for region search",
      });
    }

    if (
      value.searchMode === "hotels" &&
      (!value.hotelIds || value.hotelIds.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hotelIds"],
        message: "hotelIds is required for hotels search",
      });
    }
  });

const searchResponseSchema = z.object({
  requestId: z.string(),
  total: z.number(),
  hotels: z.array(
    z.object({
      hotelId: z.string(),
      hotelName: z.string(),
      regionName: z.string().optional(),
      stars: z.number().optional(),
      imageUrls: z.array(z.string()).optional(),
      primaryImageUrl: z.string().optional(),
      priceAmount: z.number(),
      priceCurrency: z.string(),
      mealPlan: z.string().optional(),
      refundable: z.boolean(),
    }),
  ),
});

const staticHotelLookupResponseSchema = z.object({
  items: z.array(
    z.object({
      hotelId: z.string(),
      hid: z.string().optional(),
      name: z.string(),
      regionId: z.string().optional(),
      regionName: z.string().optional(),
      countryCode: z.string().optional(),
      stars: z.number().optional(),
      imageUrls: z.array(z.string()).optional(),
      primaryImageUrl: z.string().optional(),
    }),
  ),
  total: z.number(),
});

const staticRegionLookupResponseSchema = z.object({
  items: z.array(
    z.object({
      regionId: z.string(),
      name: z.string(),
      type: z.string().optional(),
      parentId: z.string().optional(),
      countryCode: z.string().optional(),
    }),
  ),
  total: z.number(),
});

const hotelPageRequestSchema = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().date(),
  checkOut: z.string().date(),
  occupancies: z.array(occupancySchema).min(1),
  nationality: z.string().length(2).optional(),
  currency: z.string().length(3).optional(),
});

const hotelPageResponseSchema = z.object({
  hotelId: z.string(),
  hotelName: z.string(),
  rates: z.array(
    z.object({
      amount: z.number(),
      currency: z.string(),
      mealPlan: z.string().optional(),
      refundable: z.boolean(),
    }),
  ),
});

const destinationLookupResponseSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.string().optional(),
      countryCode: z.string().optional(),
    }),
  ),
});

const hotelContentSchema = z.object({
  hotelId: z.string(),
  name: z.string(),
  address: z.string().optional(),
  description: z.string().optional(),
  stars: z.number().optional(),
  amenities: z.array(z.string()),
  photos: z.array(z.string()),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export type SearchPayload = z.infer<typeof searchPayloadSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;
export type HotelContent = z.infer<typeof hotelContentSchema>;
export type DestinationLookupResponse = z.infer<
  typeof destinationLookupResponseSchema
>;
export type StaticHotelLookupResponse = z.infer<
  typeof staticHotelLookupResponseSchema
>;
export type StaticRegionLookupResponse = z.infer<
  typeof staticRegionLookupResponseSchema
>;
export type HotelPageRequest = z.infer<typeof hotelPageRequestSchema>;
export type HotelPageResponse = z.infer<typeof hotelPageResponseSchema>;

export const searchHotels = async (
  payload: SearchPayload,
): Promise<SearchResponse> => {
  const validated = searchPayloadSchema.parse(payload);

  const response = await fetch(`${env.VITE_API_BASE_URL}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validated),
  });

  if (!response.ok) {
    throw new Error(`Search failed (${response.status})`);
  }

  const json = await response.json();
  return searchResponseSchema.parse(json);
};

export const fetchHotelContent = async (
  hotelId: string,
): Promise<HotelContent> => {
  const response = await fetch(
    `${env.VITE_API_BASE_URL}/api/hotels/${hotelId}`,
  );

  if (!response.ok) {
    throw new Error(`Hotel content failed (${response.status})`);
  }

  const json = await response.json();
  return hotelContentSchema.parse(json);
};

export const lookupDestinations = async (
  query: string,
): Promise<DestinationLookupResponse> => {
  const response = await fetch(
    `${env.VITE_API_BASE_URL}/api/lookups/destinations?query=${encodeURIComponent(query)}`,
  );

  if (!response.ok) {
    throw new Error(`Destination lookup failed (${response.status})`);
  }

  const json = await response.json();
  return destinationLookupResponseSchema.parse(json);
};

export const lookupStaticHotels = async (
  query: string,
  limit = 15,
): Promise<StaticHotelLookupResponse> => {
  const params = new URLSearchParams();
  params.set("query", query);
  params.set("limit", String(limit));

  const response = await fetch(
    `${env.VITE_API_BASE_URL}/api/static/hotels?${params.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`Static hotel lookup failed (${response.status})`);
  }

  const json = await response.json();
  return staticHotelLookupResponseSchema.parse(json);
};

export const lookupStaticRegions = async (
  query: string,
  limit = 15,
): Promise<StaticRegionLookupResponse> => {
  const params = new URLSearchParams();
  params.set("query", query);
  params.set("limit", String(limit));

  const response = await fetch(
    `${env.VITE_API_BASE_URL}/api/static/regions?${params.toString()}`,
  );

  if (!response.ok) {
    throw new Error(`Static region lookup failed (${response.status})`);
  }

  const json = await response.json();
  return staticRegionLookupResponseSchema.parse(json);
};

export const fetchHotelPage = async (
  payload: HotelPageRequest,
): Promise<HotelPageResponse> => {
  const validated = hotelPageRequestSchema.parse(payload);

  const response = await fetch(`${env.VITE_API_BASE_URL}/api/hotels/hp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validated),
  });

  if (!response.ok) {
    throw new Error(`Hotel page failed (${response.status})`);
  }

  const json = await response.json();
  return hotelPageResponseSchema.parse(json);
};
