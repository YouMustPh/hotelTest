import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  fetchHotelPage,
  fetchHotelContent,
  lookupDestinations,
  lookupStaticHotels,
  lookupStaticRegions,
  searchHotels,
  searchPayloadSchema,
  type HotelPageRequest,
  type SearchPayload,
} from "@/lib/api";
import { HotelDetailsPanel } from "@/components/features/HotelDetailsPanel";
import { SearchFormPanel } from "@/components/features/SearchFormPanel";
import { SearchResultsPanel } from "@/components/features/SearchResultsPanel";

export default function App(): JSX.Element {
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null);
  const [latestSearchPayload, setLatestSearchPayload] =
    useState<SearchPayload | null>(null);
  const [destinationLookupQuery, setDestinationLookupQuery] =
    useState<string>("");
  const [hotelIdsInput, setHotelIdsInput] = useState<string>("");

  const form = useForm<SearchPayload>({
    resolver: zodResolver(searchPayloadSchema),
    defaultValues: {
      searchMode: "region",
      destinationId: "",
      checkIn: "",
      checkOut: "",
      occupancies: [{ adults: 2 }],
      nationality: "BR",
      currency: "USD",
      limit: 25,
      offset: 0,
    },
  });

  const searchMode = form.watch("searchMode");

  const staticRegionsQuery = useQuery({
    queryKey: ["static-regions", destinationLookupQuery],
    queryFn: () => lookupStaticRegions(destinationLookupQuery, 12),
    enabled:
      searchMode === "region" && destinationLookupQuery.trim().length >= 2,
  });

  const staticHotelsQuery = useQuery({
    queryKey: ["static-hotels", hotelIdsInput],
    queryFn: () => lookupStaticHotels(hotelIdsInput, 12),
    enabled: searchMode === "hotels" && hotelIdsInput.trim().length >= 2,
  });

  const searchMutation = useMutation({ mutationFn: searchHotels });

  const hotelQuery = useQuery({
    queryKey: ["hotel-content", selectedHotelId],
    queryFn: () => fetchHotelContent(selectedHotelId as string),
    enabled: Boolean(selectedHotelId),
  });

  const destinationsQuery = useQuery({
    queryKey: ["destination-lookup", destinationLookupQuery],
    queryFn: () => lookupDestinations(destinationLookupQuery),
    enabled:
      searchMode === "region" && destinationLookupQuery.trim().length >= 2,
  });

  const hotelPageQuery = useQuery({
    queryKey: ["hotel-page", selectedHotelId, latestSearchPayload],
    queryFn: () => {
      const payload: HotelPageRequest = {
        hotelId: selectedHotelId as string,
        checkIn: (latestSearchPayload as SearchPayload).checkIn,
        checkOut: (latestSearchPayload as SearchPayload).checkOut,
        occupancies: (latestSearchPayload as SearchPayload).occupancies,
        nationality: (latestSearchPayload as SearchPayload).nationality,
        currency: (latestSearchPayload as SearchPayload).currency,
      };
      return fetchHotelPage(payload);
    },
    enabled: Boolean(selectedHotelId && latestSearchPayload),
  });

  const destinationRegionItems = (destinationsQuery.data?.items ?? []).filter(
    (item) => /^\d+$/.test(item.id),
  );

  const staticRegionItems = staticRegionsQuery.data?.items ?? [];
  const staticHotelItems = staticHotelsQuery.data?.items ?? [];

  const onSubmit = form.handleSubmit((values) => {
    const normalizedHotelIds = hotelIdsInput
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    const payload: SearchPayload =
      values.searchMode === "hotels"
        ? { ...values, destinationId: undefined, hotelIds: normalizedHotelIds }
        : { ...values, hotelIds: undefined };

    searchMutation.mutate(payload);
    setLatestSearchPayload(payload);
    setSelectedHotelId(null);
  });

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_10%,#19324a_0%,#0f172a_40%,#020617_100%)] p-6 text-slate-50">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[360px_1fr]">
        <SearchFormPanel
          form={form}
          searchMode={searchMode}
          destinationLookupQuery={destinationLookupQuery}
          onDestinationLookupQueryChange={setDestinationLookupQuery}
          destinationItems={destinationRegionItems}
          destinationLookupLoading={destinationsQuery.isLoading}
          staticRegionItems={staticRegionItems}
          staticRegionLookupLoading={staticRegionsQuery.isLoading}
          hotelIdsInput={hotelIdsInput}
          onHotelIdsInputChange={setHotelIdsInput}
          staticHotelItems={staticHotelItems}
          staticHotelLookupLoading={staticHotelsQuery.isLoading}
          onSubmit={onSubmit}
          searchPending={searchMutation.isPending}
          searchErrorMessage={
            searchMutation.error
              ? (searchMutation.error as Error).message
              : undefined
          }
        />

        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <SearchResultsPanel
            data={searchMutation.data}
            onSelectHotel={setSelectedHotelId}
          />

          <HotelDetailsPanel
            selectedHotelId={selectedHotelId}
            hotelContentLoading={hotelQuery.isLoading}
            hotelContentErrorMessage={
              hotelQuery.error ? (hotelQuery.error as Error).message : undefined
            }
            hotelContent={hotelQuery.data}
            hotelPageLoading={hotelPageQuery.isLoading}
            hotelPageErrorMessage={
              hotelPageQuery.error
                ? (hotelPageQuery.error as Error).message
                : undefined
            }
            hotelPage={hotelPageQuery.data}
          />
        </div>
      </div>
    </div>
  );
}
