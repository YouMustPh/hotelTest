export type Occupancy = {
  adults: number;
  childrenAges?: number[] | undefined;
};

export type SearchRequest = {
  searchMode?: "region" | "hotels" | undefined;
  destinationId?: string | undefined;
  hotelIds?: string[] | undefined;
  checkIn: string;
  checkOut: string;
  occupancies: Occupancy[];
  nationality?: string | undefined;
  currency?: string | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
};

export type DestinationLookupItem = {
  id: string;
  name: string;
  type?: string | undefined;
  countryCode?: string | undefined;
  supplierRaw?: unknown | undefined;
};

export type DestinationLookupResponse = {
  items: DestinationLookupItem[];
};

export type HotelPageRequest = {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  occupancies: Occupancy[];
  nationality?: string | undefined;
  currency?: string | undefined;
};

export type HotelPageRate = {
  amount: number;
  currency: string;
  mealPlan?: string | undefined;
  refundable: boolean;
  supplierRaw?: unknown | undefined;
};

export type HotelPageResponse = {
  hotelId: string;
  hotelName: string;
  rates: HotelPageRate[];
  supplierRaw?: unknown | undefined;
};

export type BookingPrebookRequest = {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  occupancies: Occupancy[];
  residency?: string | undefined;
  currency?: string | undefined;
  language?: string | undefined;
  userIp: string;
  sourceBookHash?: string | undefined;
  priceIncreasePercent?: number | undefined;
};

export type BookingPrebookResponse = {
  sessionId: string;
  partnerOrderId: string;
  hotelId: string;
  prebookBookHash: string;
  expiresAt?: string | undefined;
  status?: string | undefined;
  amount?: number | undefined;
  currency?: string | undefined;
  raw: unknown;
};

export type BookingGuest = {
  firstName: string;
  lastName: string;
};

export type BookingCreateRequest = {
  sessionId: string;
};

export type BookingCreateResponse = {
  sessionId: string;
  partnerOrderId: string;
  status: string;
  raw: unknown;
};

export type BookingStartRequest = {
  sessionId: string;
  guests: BookingGuest[];
  holder: BookingGuest;
  email: string;
  phone: string;
};

export type BookingStartResponse = {
  sessionId: string;
  partnerOrderId: string;
  status: string;
  raw: unknown;
};

export type BookingStatusRequest = {
  sessionId: string;
};

export type BookingStatusResponse = {
  sessionId: string;
  partnerOrderId: string;
  status: string;
  raw: unknown;
};

export type SearchHotelRate = {
  hotelId: string;
  hotelName: string;
  regionName?: string | undefined;
  stars?: number | undefined;
  imageUrls?: string[] | undefined;
  primaryImageUrl?: string | undefined;
  priceAmount: number;
  priceCurrency: string;
  mealPlan?: string | undefined;
  refundable: boolean;
  supplierRaw?: unknown | undefined;
};

export type SearchResponse = {
  requestId: string;
  total: number;
  hotels: SearchHotelRate[];
};

export type HotelContentResponse = {
  hotelId: string;
  name: string;
  address?: string | undefined;
  description?: string | undefined;
  stars?: number | undefined;
  amenities: string[];
  photos: string[];
  latitude?: number | undefined;
  longitude?: number | undefined;
  policies?: Record<string, unknown> | undefined;
  supplierRaw?: unknown | undefined;
};

export type StaticHotelLookupItem = {
  hotelId: string;
  hid?: string | undefined;
  name: string;
  regionId?: string | undefined;
  regionName?: string | undefined;
  countryCode?: string | undefined;
  stars?: number | undefined;
  imageUrls?: string[] | undefined;
  primaryImageUrl?: string | undefined;
};

export type StaticHotelLookupResponse = {
  items: StaticHotelLookupItem[];
  total: number;
};

export type StaticRegionLookupItem = {
  regionId: string;
  name: string;
  type?: string | undefined;
  parentId?: string | undefined;
  countryCode?: string | undefined;
};

export type StaticRegionLookupResponse = {
  items: StaticRegionLookupItem[];
  total: number;
};

export type StaticSyncMode = "full" | "incremental" | "regions";

export type StaticSyncTriggerRequest = {
  mode: StaticSyncMode;
};

export type StaticSyncTriggerResponse = {
  accepted: boolean;
  mode: StaticSyncMode;
};

export type StaticSyncStateItem = {
  key: string;
  lastUpdate?: string | undefined;
  lastSyncedAt?: string | undefined;
  lastStartedAt?: string | undefined;
  lastStatus?: string | undefined;
  lastError?: string | undefined;
  recordsProcessed: number;
};

export type StaticSyncStatusResponse = {
  running: boolean;
  items: StaticSyncStateItem[];
};
