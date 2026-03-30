import type { JSX } from "react";
import { Hotel } from "lucide-react";
import type { HotelContent, HotelPageResponse } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const toRenderableImageUrl = (url: string): string =>
  url.replace(/\{size\}/gi, "x500").replace(/%7Bsize%7D/gi, "x500");

type Props = {
  selectedHotelId: string | null;
  hotelContentLoading: boolean;
  hotelContentErrorMessage?: string | undefined;
  hotelContent?: HotelContent | undefined;
  hotelPageLoading: boolean;
  hotelPageErrorMessage?: string | undefined;
  hotelPage?: HotelPageResponse | undefined;
};

export function HotelDetailsPanel({
  selectedHotelId,
  hotelContentLoading,
  hotelContentErrorMessage,
  hotelContent,
  hotelPageLoading,
  hotelPageErrorMessage,
  hotelPage,
}: Props): JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Hotel className="h-5 w-5" />
          Hotel Content
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!selectedHotelId ? (
          <p className="text-sm text-slate-300">
            Select one hotel from results to load content.
          </p>
        ) : hotelContentLoading ? (
          <p className="text-sm text-slate-300">Loading content...</p>
        ) : hotelContentErrorMessage ? (
          <p className="text-sm text-red-300">{hotelContentErrorMessage}</p>
        ) : hotelContent ? (
          <div className="space-y-3">
            <h3 className="text-base font-semibold">{hotelContent.name}</h3>
            <p className="text-sm text-slate-300">
              {hotelContent.address ?? "No address"}
            </p>
            <p className="text-sm text-slate-200">
              {hotelContent.description ?? "No description"}
            </p>
            <p className="text-sm text-slate-300">
              Amenities:{" "}
              {hotelContent.amenities.slice(0, 8).join(", ") || "None"}
            </p>

            <div className="space-y-2 rounded-md border border-slate-700 bg-slate-900/50 p-3">
              <p className="text-sm font-semibold">Hotel Page Rates</p>
              {hotelPageLoading ? (
                <p className="text-xs text-slate-300">Loading rates...</p>
              ) : hotelPageErrorMessage ? (
                <p className="text-xs text-red-300">{hotelPageErrorMessage}</p>
              ) : hotelPage?.rates.length ? (
                hotelPage.rates.slice(0, 5).map((rate, index) => (
                  <p
                    key={`${rate.currency}-${rate.amount}-${index}`}
                    className="text-xs text-slate-200"
                  >
                    {rate.currency} {rate.amount.toFixed(2)} -{" "}
                    {rate.refundable ? "Refundable" : "Non-refundable"}
                  </p>
                ))
              ) : (
                <p className="text-xs text-slate-300">
                  No rates returned for current search context.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {hotelContent.photos.slice(0, 4).map((photo) => (
                <img
                  alt={hotelContent.name}
                  className="h-20 w-full rounded object-cover"
                  key={photo}
                  src={toRenderableImageUrl(photo)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
