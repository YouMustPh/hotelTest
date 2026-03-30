import type { BaseSyntheticEvent, JSX } from "react";
import type { UseFormReturn } from "react-hook-form";
import type {
  DestinationLookupResponse,
  SearchPayload,
  StaticHotelLookupResponse,
  StaticRegionLookupResponse,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";

const toRenderableImageUrl = (url: string): string =>
  url.replace(/\{size\}/gi, "x150").replace(/%7Bsize%7D/gi, "x150");

type Props = {
  form: UseFormReturn<SearchPayload>;
  searchMode: "region" | "hotels";
  destinationLookupQuery: string;
  onDestinationLookupQueryChange: (value: string) => void;
  destinationItems: DestinationLookupResponse["items"];
  destinationLookupLoading: boolean;
  staticRegionItems: StaticRegionLookupResponse["items"];
  staticRegionLookupLoading: boolean;
  hotelIdsInput: string;
  onHotelIdsInputChange: (value: string) => void;
  staticHotelItems: StaticHotelLookupResponse["items"];
  staticHotelLookupLoading: boolean;
  onSubmit: (event?: BaseSyntheticEvent) => Promise<void>;
  searchPending: boolean;
  searchErrorMessage?: string | undefined;
};

export function SearchFormPanel({
  form,
  searchMode,
  destinationLookupQuery,
  onDestinationLookupQueryChange,
  destinationItems,
  destinationLookupLoading,
  staticRegionItems,
  staticRegionLookupLoading,
  hotelIdsInput,
  onHotelIdsInputChange,
  staticHotelItems,
  staticHotelLookupLoading,
  onSubmit,
  searchPending,
  searchErrorMessage,
}: Props): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Search Hotels
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <input type="hidden" {...form.register("searchMode")} />
          <div className="space-y-2">
            <Label>Search Mode</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`rounded border px-3 py-2 text-sm ${
                  searchMode === "region"
                    ? "border-slate-300 bg-slate-700"
                    : "border-slate-700 bg-slate-900"
                }`}
                onClick={() => form.setValue("searchMode", "region")}
              >
                Region SERP
              </button>
              <button
                type="button"
                className={`rounded border px-3 py-2 text-sm ${
                  searchMode === "hotels"
                    ? "border-slate-300 bg-slate-700"
                    : "border-slate-700 bg-slate-900"
                }`}
                onClick={() => form.setValue("searchMode", "hotels")}
              >
                Hotels SERP
              </button>
            </div>
          </div>

          {searchMode === "region" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="destinationLookup">Destination Lookup</Label>
                <Input
                  id="destinationLookup"
                  placeholder="Type a city or hotel name"
                  value={destinationLookupQuery}
                  onChange={(event) =>
                    onDestinationLookupQueryChange(event.target.value)
                  }
                />
                {destinationLookupQuery.trim().length >= 2 ? (
                  <div className="max-h-56 space-y-2 overflow-auto rounded-md border border-slate-700 bg-slate-950/60 p-2">
                    {destinationLookupLoading ? (
                      <p className="text-xs text-slate-400">
                        Looking up destinations...
                      </p>
                    ) : destinationItems.length ? (
                      destinationItems.slice(0, 6).map((item) => (
                        <button
                          key={`${item.id}-${item.name}`}
                          type="button"
                          className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-slate-800"
                          onClick={() => {
                            form.setValue("destinationId", item.id, {
                              shouldValidate: true,
                            });
                            onDestinationLookupQueryChange(item.name);
                          }}
                        >
                          <span className="font-medium">{item.name}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            ID: {item.id}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400">
                        No region IDs found for this query.
                      </p>
                    )}

                    <div className="border-t border-slate-800 pt-2">
                      <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                        Static Regions
                      </p>
                      {staticRegionLookupLoading ? (
                        <p className="text-xs text-slate-400">
                          Looking up static regions...
                        </p>
                      ) : staticRegionItems.length ? (
                        staticRegionItems.slice(0, 6).map((item) => (
                          <button
                            key={`static-region-${item.regionId}`}
                            type="button"
                            className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-slate-800"
                            onClick={() => {
                              form.setValue("destinationId", item.regionId, {
                                shouldValidate: true,
                              });
                              onDestinationLookupQueryChange(item.name);
                            }}
                          >
                            <span className="font-medium">{item.name}</span>
                            <span className="ml-2 text-xs text-slate-400">
                              ID: {item.regionId}
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">
                          No static regions yet.
                        </p>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="destinationId">Destination ID</Label>
                <Input
                  id="destinationId"
                  placeholder="e.g. 2734"
                  {...form.register("destinationId")}
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="hotelIds">Hotel IDs (comma-separated)</Label>
                <Input
                  id="hotelIds"
                  placeholder="Type hotel name or ID from static dataset"
                  value={hotelIdsInput}
                  onChange={(event) =>
                    onHotelIdsInputChange(event.target.value)
                  }
                />
              </div>

              {hotelIdsInput.trim().length >= 2 ? (
                <div className="max-h-40 space-y-1 overflow-auto rounded-md border border-slate-700 bg-slate-950/60 p-2">
                  {staticHotelLookupLoading ? (
                    <p className="text-xs text-slate-400">
                      Looking up static hotels...
                    </p>
                  ) : staticHotelItems.length ? (
                    staticHotelItems.slice(0, 8).map((item) => (
                      <button
                        key={`static-hotel-${item.hotelId}`}
                        type="button"
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-slate-800"
                        onClick={() => onHotelIdsInputChange(item.hotelId)}
                      >
                        {item.primaryImageUrl ? (
                          <img
                            src={toRenderableImageUrl(item.primaryImageUrl)}
                            alt={item.name}
                            className="h-10 w-14 rounded object-cover"
                            loading="lazy"
                          />
                        ) : null}
                        <span>
                          <span className="font-medium">{item.name}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            ID: {item.hotelId}
                          </span>
                          {item.regionName ? (
                            <span className="block text-[11px] text-slate-500">
                              {item.regionName}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500">
                      No static hotels found.
                    </p>
                  )}
                </div>
              ) : null}
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="checkIn">Check-in</Label>
              <Input id="checkIn" type="date" {...form.register("checkIn")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checkOut">Check-out</Label>
              <Input id="checkOut" type="date" {...form.register("checkOut")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="nationality">Nationality</Label>
              <Input
                id="nationality"
                maxLength={2}
                {...form.register("nationality")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input
                id="currency"
                maxLength={3}
                {...form.register("currency")}
              />
            </div>
          </div>

          <Button className="w-full" disabled={searchPending} type="submit">
            {searchPending ? "Searching..." : "Run Search"}
          </Button>

          {searchErrorMessage ? (
            <p className="text-sm text-red-300">{searchErrorMessage}</p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
