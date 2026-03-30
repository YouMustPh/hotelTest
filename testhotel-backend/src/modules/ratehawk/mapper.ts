import type {
  BookingCreateResponse,
  BookingPrebookRequest,
  BookingPrebookResponse,
  BookingStartRequest,
  BookingStartResponse,
  BookingStatusResponse,
  DestinationLookupResponse,
  HotelContentResponse,
  HotelPageRequest,
  HotelPageResponse,
  SearchRequest,
  SearchResponse,
} from "../../types/api.js";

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

export const mapBookingPrebookRequestToSupplier = (
  payload: BookingPrebookRequest,
): Record<string, unknown> => ({
  id: payload.hotelId,
  checkin: payload.checkIn,
  checkout: payload.checkOut,
  residency: payload.residency ?? "BR",
  language: payload.language ?? "en",
  guests: payload.occupancies.map((room) => ({
    adults: room.adults,
    children: room.childrenAges ?? [],
  })),
  currency: payload.currency ?? "USD",
  ...(payload.sourceBookHash ? { book_hash: payload.sourceBookHash } : {}),
  ...(typeof payload.priceIncreasePercent === "number"
    ? { price_increase_percent: payload.priceIncreasePercent }
    : {}),
});

export const mapSupplierPrebookToInternal = (
  sessionId: string,
  hotelId: string,
  partnerOrderId: string,
  raw: unknown,
): BookingPrebookResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const data =
    typeof asRecord.data === "object" && asRecord.data !== null
      ? (asRecord.data as Record<string, unknown>)
      : asRecord;

  const amount =
    toNumber(data.price) ??
    toNumber(data.amount) ??
    toNumber(
      (data.payment_options as Record<string, unknown> | undefined)
        ?.show_amount,
    );

  const currency =
    (typeof data.currency === "string" && data.currency) ||
    (typeof (data.payment_options as Record<string, unknown> | undefined)
      ?.show_currency_code === "string"
      ? ((data.payment_options as Record<string, unknown>)
          .show_currency_code as string)
      : undefined);

  return {
    sessionId,
    partnerOrderId,
    hotelId,
    prebookBookHash: String(data.book_hash ?? data.hash ?? ""),
    expiresAt:
      typeof data.expires_at === "string"
        ? data.expires_at
        : typeof data.expires === "string"
          ? data.expires
          : undefined,
    status:
      typeof asRecord.status === "string"
        ? asRecord.status
        : typeof data.status === "string"
          ? data.status
          : undefined,
    amount: amount ?? undefined,
    currency,
    raw,
  };
};

export const mapCreateBookingRequestToSupplier = (payload: {
  partnerOrderId: string;
  bookHash: string;
  userIp: string;
  language?: string;
}): Record<string, unknown> => ({
  partner_order_id: payload.partnerOrderId,
  book_hash: payload.bookHash,
  language: payload.language ?? "en",
  user_ip: payload.userIp,
});

export const mapSupplierCreateBookingToInternal = (
  sessionId: string,
  partnerOrderId: string,
  raw: unknown,
): BookingCreateResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  return {
    sessionId,
    partnerOrderId,
    status:
      typeof asRecord.status === "string" ? asRecord.status : "processing",
    raw,
  };
};

export const mapStartBookingRequestToSupplier = (
  payload: BookingStartRequest,
  partnerOrderId: string,
): Record<string, unknown> => ({
  partner_order_id: partnerOrderId,
  guests: payload.guests.map((guest) => ({
    first_name: guest.firstName,
    last_name: guest.lastName,
  })),
  holder: {
    first_name: payload.holder.firstName,
    last_name: payload.holder.lastName,
  },
  email: payload.email,
  phone: payload.phone,
});

export const mapSupplierStartBookingToInternal = (
  sessionId: string,
  partnerOrderId: string,
  raw: unknown,
): BookingStartResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  return {
    sessionId,
    partnerOrderId,
    status:
      typeof asRecord.status === "string" ? asRecord.status : "processing",
    raw,
  };
};

export const mapSupplierBookingStatusToInternal = (
  sessionId: string,
  partnerOrderId: string,
  raw: unknown,
): BookingStatusResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  return {
    sessionId,
    partnerOrderId,
    status:
      typeof asRecord.status === "string" ? asRecord.status : "processing",
    raw,
  };
};

export const mapSearchRequestToSupplier = (
  payload: SearchRequest,
): Record<string, unknown> => ({
  checkin: payload.checkIn,
  checkout: payload.checkOut,
  residency: payload.nationality ?? "BR",
  language: "en",
  guests: payload.occupancies.map((room) => ({
    adults: room.adults,
    children: room.childrenAges ?? [],
  })),
  region_id: Number(payload.destinationId),
  currency: payload.currency ?? "USD",
  limit: payload.limit ?? 25,
  offset: payload.offset ?? 0,
});

export const mapSearchHotelsRequestToSupplier = (
  payload: SearchRequest,
): Record<string, unknown> => ({
  checkin: payload.checkIn,
  checkout: payload.checkOut,
  residency: payload.nationality ?? "BR",
  language: "en",
  guests: payload.occupancies.map((room) => ({
    adults: room.adults,
    children: room.childrenAges ?? [],
  })),
  ids: (payload.hotelIds ?? []).map((id) => String(id)),
  currency: payload.currency ?? "USD",
  limit: payload.limit ?? 25,
  offset: payload.offset ?? 0,
});

export const mapSupplierSearchToInternal = (raw: unknown): SearchResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const dataRecord =
    typeof asRecord.data === "object" && asRecord.data !== null
      ? (asRecord.data as Record<string, unknown>)
      : {};

  const hotelsRaw = Array.isArray(asRecord.data)
    ? asRecord.data
    : Array.isArray(dataRecord.hotels)
      ? (dataRecord.hotels as unknown[])
      : Array.isArray(dataRecord.results)
        ? (dataRecord.results as unknown[])
        : typeof dataRecord.hotels === "object" && dataRecord.hotels !== null
          ? Object.values(dataRecord.hotels as Record<string, unknown>)
          : [];

  const hotels = hotelsRaw.map((item) => {
    const row =
      typeof item === "object" && item !== null
        ? (item as Record<string, unknown>)
        : {};
    const id = row.id ?? row.hotel_id ?? row.hid ?? "unknown";
    const rates = Array.isArray(row.rates) ? row.rates : [];
    const firstRate = (
      typeof rates[0] === "object" && rates[0] !== null ? rates[0] : {}
    ) as Record<string, unknown>;

    const paymentOptions =
      typeof firstRate.payment_options === "object" &&
      firstRate.payment_options !== null
        ? (firstRate.payment_options as Record<string, unknown>)
        : {};
    const paymentTypes = Array.isArray(paymentOptions.payment_types)
      ? (paymentOptions.payment_types as unknown[])
      : [];
    const firstPaymentType =
      typeof paymentTypes[0] === "object" && paymentTypes[0] !== null
        ? (paymentTypes[0] as Record<string, unknown>)
        : {};

    const amount =
      toNumber(firstRate.price) ??
      toNumber(firstPaymentType.show_amount) ??
      toNumber(firstPaymentType.amount) ??
      toNumber(row.min_price) ??
      0;
    const currency =
      firstRate.currency ??
      firstPaymentType.show_currency_code ??
      firstPaymentType.currency_code ??
      row.currency ??
      "USD";

    const region =
      typeof row.region === "object" && row.region !== null
        ? (row.region as Record<string, unknown>)
        : null;

    return {
      hotelId: String(id),
      hotelName: String(row.name ?? "Unknown hotel"),
      regionName:
        typeof row.region === "string"
          ? row.region
          : typeof region?.name === "string"
            ? region.name
            : undefined,
      stars: toNumber(row.stars),
      priceAmount: amount,
      priceCurrency: String(currency),
      mealPlan: typeof firstRate.meal === "string" ? firstRate.meal : undefined,
      refundable: Boolean(firstRate.refundable ?? false),
      supplierRaw: row,
    };
  });

  return {
    requestId: String(asRecord.request_id ?? crypto.randomUUID()),
    total:
      toNumber(asRecord.total) ??
      toNumber(dataRecord.total) ??
      toNumber(dataRecord.count) ??
      hotels.length,
    hotels,
  };
};

export const mapHotelPageRequestToSupplier = (
  payload: HotelPageRequest,
): Record<string, unknown> => ({
  id: payload.hotelId,
  checkin: payload.checkIn,
  checkout: payload.checkOut,
  residency: payload.nationality ?? "BR",
  language: "en",
  guests: payload.occupancies.map((room) => ({
    adults: room.adults,
    children: room.childrenAges ?? [],
  })),
  currency: payload.currency ?? "USD",
});

export const mapSupplierHotelPageToInternal = (
  hotelId: string,
  raw: unknown,
): HotelPageResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const data =
    typeof asRecord.data === "object" && asRecord.data !== null
      ? (asRecord.data as Record<string, unknown>)
      : asRecord;
  const ratesRaw = Array.isArray(data.rates) ? data.rates : [];

  const rates = ratesRaw.map((item) => {
    const row =
      typeof item === "object" && item !== null
        ? (item as Record<string, unknown>)
        : {};

    return {
      amount: toNumber(row.price) ?? 0,
      currency: String(row.currency ?? data.currency ?? "USD"),
      mealPlan: typeof row.meal === "string" ? row.meal : undefined,
      refundable: Boolean(row.refundable ?? false),
      supplierRaw: row,
    };
  });

  return {
    hotelId,
    hotelName: String(data.name ?? "Unknown hotel"),
    rates,
    supplierRaw: raw,
  };
};

export const mapSupplierHotelInfoToInternal = (
  hotelId: string,
  raw: unknown,
): HotelContentResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const data =
    typeof asRecord.data === "object" && asRecord.data !== null
      ? (asRecord.data as Record<string, unknown>)
      : asRecord;
  const photos = extractImageUrls(data);

  return {
    hotelId,
    name: String(data.name ?? "Unknown hotel"),
    address: typeof data.address === "string" ? data.address : undefined,
    description:
      typeof data.description === "string" ? data.description : undefined,
    stars: toNumber(data.stars),
    amenities: Array.isArray(data.amenities)
      ? data.amenities.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
    photos,
    latitude: toNumber(data.latitude),
    longitude: toNumber(data.longitude),
    policies:
      typeof data.policies === "object" && data.policies !== null
        ? (data.policies as Record<string, unknown>)
        : undefined,
    supplierRaw: raw,
  };
};

export const mapSupplierDestinationsToInternal = (
  raw: unknown,
): DestinationLookupResponse => {
  const asRecord =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const rawCollections: unknown[] = [];

  if (Array.isArray(asRecord.data)) {
    rawCollections.push(...asRecord.data);
  }
  if (Array.isArray(asRecord.results)) {
    rawCollections.push(...asRecord.results);
  }

  const categoryKeys = ["regions", "cities", "hotels", "countries", "items"];
  for (const key of categoryKeys) {
    if (Array.isArray(asRecord[key])) {
      rawCollections.push(...(asRecord[key] as unknown[]));
    }
  }

  for (const value of Object.values(asRecord)) {
    if (typeof value === "object" && value !== null) {
      const nested = value as Record<string, unknown>;
      for (const key of categoryKeys) {
        if (Array.isArray(nested[key])) {
          rawCollections.push(...(nested[key] as unknown[]));
        }
      }
    }
  }

  const items = rawCollections
    .map((item) =>
      typeof item === "object" && item !== null
        ? (item as Record<string, unknown>)
        : null,
    )
    .filter((item): item is Record<string, unknown> => item !== null)
    .map((row) => {
      const id =
        row.id ??
        row.region_id ??
        row.destination_id ??
        row.hid ??
        row.hotel_id ??
        row.code;
      const name =
        row.name ?? row.full_name ?? row.label ?? row.value ?? row.region_name;

      return {
        id: String(id ?? ""),
        name: String(name ?? ""),
        type: typeof row.type === "string" ? row.type : undefined,
        countryCode:
          typeof row.country_code === "string"
            ? row.country_code
            : typeof row.country === "string"
              ? row.country
              : undefined,
        supplierRaw: row,
      };
    })
    .filter((item) => item.id.length > 0 && item.name.length > 0);

  return { items };
};
