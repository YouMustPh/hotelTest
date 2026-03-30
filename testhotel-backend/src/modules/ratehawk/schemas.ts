import { z } from "zod";

export const searchRequestSchema = z
  .object({
    searchMode: z.enum(["region", "hotels"]).default("region"),
    destinationId: z.string().min(1).optional(),
    hotelIds: z.array(z.string().min(1)).min(1).optional(),
    checkIn: z.string().date(),
    checkOut: z.string().date(),
    occupancies: z
      .array(
        z.object({
          adults: z.number().int().positive(),
          childrenAges: z.array(z.number().int().min(0).max(17)).optional(),
        }),
      )
      .min(1),
    nationality: z.string().length(2).optional(),
    currency: z.string().length(3).optional(),
    limit: z.number().int().positive().max(100).default(25),
    offset: z.number().int().min(0).default(0),
  })
  .superRefine((value, ctx) => {
    if (value.searchMode === "region" && !value.destinationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["destinationId"],
        message: "destinationId is required for region search mode",
      });
    }

    if (
      value.searchMode === "hotels" &&
      (!value.hotelIds || value.hotelIds.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hotelIds"],
        message: "hotelIds is required for hotels search mode",
      });
    }
  });

export const destinationLookupQuerySchema = z.object({
  query: z.string().min(1).max(200),
});

export const hotelPageRequestSchema = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().date(),
  checkOut: z.string().date(),
  occupancies: z
    .array(
      z.object({
        adults: z.number().int().positive(),
        childrenAges: z.array(z.number().int().min(0).max(17)).optional(),
      }),
    )
    .min(1),
  nationality: z.string().length(2).optional(),
  currency: z.string().length(3).optional(),
});

const bookingGuestSchema = z.object({
  firstName: z.string().min(1).max(120),
  lastName: z.string().min(1).max(120),
});

export const bookingPrebookRequestSchema = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().date(),
  checkOut: z.string().date(),
  occupancies: z
    .array(
      z.object({
        adults: z.number().int().positive(),
        childrenAges: z.array(z.number().int().min(0).max(17)).optional(),
      }),
    )
    .min(1),
  residency: z.string().length(2).optional(),
  currency: z.string().length(3).optional(),
  language: z.string().min(2).max(12).optional(),
  userIp: z.string().min(7).max(64),
  sourceBookHash: z.string().min(3).max(512).optional(),
  priceIncreasePercent: z.number().min(0).max(100).optional(),
});

export const bookingCreateRequestSchema = z.object({
  sessionId: z.string().min(1),
});

export const bookingStartRequestSchema = z.object({
  sessionId: z.string().min(1),
  guests: z.array(bookingGuestSchema).min(1),
  holder: bookingGuestSchema,
  email: z.string().email(),
  phone: z.string().min(3).max(64),
});

export const bookingStatusRequestSchema = z.object({
  sessionId: z.string().min(1),
});

export const bookingPrebookResponseSchema = z.object({
  sessionId: z.string(),
  partnerOrderId: z.string(),
  hotelId: z.string(),
  prebookBookHash: z.string(),
  expiresAt: z.string().optional(),
  status: z.string().optional(),
  amount: z.number().optional(),
  currency: z.string().optional(),
  raw: z.unknown(),
});

export const bookingCreateResponseSchema = z.object({
  sessionId: z.string(),
  partnerOrderId: z.string(),
  status: z.string(),
  raw: z.unknown(),
});

export const bookingStartResponseSchema = z.object({
  sessionId: z.string(),
  partnerOrderId: z.string(),
  status: z.string(),
  raw: z.unknown(),
});

export const bookingStatusResponseSchema = z.object({
  sessionId: z.string(),
  partnerOrderId: z.string(),
  status: z.string(),
  raw: z.unknown(),
});

export const searchResponseSchema = z.object({
  requestId: z.string(),
  total: z.number().int().nonnegative(),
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
      supplierRaw: z.unknown().optional(),
    }),
  ),
});

export const hotelContentResponseSchema = z.object({
  hotelId: z.string(),
  name: z.string(),
  address: z.string().optional(),
  description: z.string().optional(),
  stars: z.number().optional(),
  amenities: z.array(z.string()),
  photos: z.array(z.string()),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  policies: z.record(z.unknown()).optional(),
  supplierRaw: z.unknown().optional(),
});

export const staticHotelLookupQuerySchema = z.object({
  query: z.string().min(1).max(200),
  limit: z.coerce.number().int().positive().max(100).default(15),
});

export const staticRegionLookupQuerySchema = z.object({
  query: z.string().min(1).max(200),
  limit: z.coerce.number().int().positive().max(100).default(15),
});

export const staticSyncTriggerSchema = z.object({
  mode: z.enum(["full", "incremental", "regions"]),
});

export const staticHotelLookupResponseSchema = z.object({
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
  total: z.number().int().nonnegative(),
});

export const staticRegionLookupResponseSchema = z.object({
  items: z.array(
    z.object({
      regionId: z.string(),
      name: z.string(),
      type: z.string().optional(),
      parentId: z.string().optional(),
      countryCode: z.string().optional(),
    }),
  ),
  total: z.number().int().nonnegative(),
});

export const staticSyncStatusResponseSchema = z.object({
  running: z.boolean(),
  items: z.array(
    z.object({
      key: z.string(),
      lastUpdate: z.string().optional(),
      lastSyncedAt: z.string().optional(),
      lastStartedAt: z.string().optional(),
      lastStatus: z.string().optional(),
      lastError: z.string().optional(),
      recordsProcessed: z.number().int().nonnegative(),
    }),
  ),
});
