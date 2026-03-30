import type { JSX } from "react";
import type { SearchResponse } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const toRenderableImageUrl = (url: string): string =>
  url.replace(/\{size\}/gi, "x300").replace(/%7Bsize%7D/gi, "x300");

type Props = {
  data?: SearchResponse | undefined;
  onSelectHotel: (hotelId: string) => void;
};

export function SearchResultsPanel({
  data,
  onSelectHotel,
}: Props): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Search Results</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data?.hotels?.map((hotel) => (
            <button
              className="w-full rounded-md border border-slate-700 bg-slate-900/40 p-4 text-left transition hover:border-slate-500"
              key={hotel.hotelId}
              onClick={() => onSelectHotel(hotel.hotelId)}
              type="button"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {hotel.primaryImageUrl ? (
                    <img
                      src={toRenderableImageUrl(hotel.primaryImageUrl)}
                      alt={hotel.hotelName}
                      className="h-14 w-20 rounded object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <div>
                    <p className="font-semibold">{hotel.hotelName}</p>
                    <p className="text-sm text-slate-300">
                      {hotel.regionName ?? "No region"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">
                    {hotel.priceCurrency} {hotel.priceAmount.toFixed(2)}
                  </p>
                  <p className="text-xs text-slate-300">
                    {hotel.refundable ? "Refundable" : "Non-refundable"}
                  </p>
                </div>
              </div>
            </button>
          ))}
          {!data?.hotels?.length ? (
            <p className="text-sm text-slate-300">
              No results yet. Run a search to see available rates.
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
