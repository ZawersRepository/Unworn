"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin, ShieldAlert } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListing } from "@/lib/api/listings";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const listingId = params?.id ?? null;
  const { data: listing, isLoading, isError, error } = useListing(listingId);

  if (isLoading) {
    return <div className="py-12 text-sm text-muted">Loading garment...</div>;
  }

  if (isError || !listing) {
    return (
      <EmptyState
        title="Listing not found"
        description={
          error instanceof Error
            ? error.message
            : "This listing may have been removed or requires login."
        }
        action={
          <Button asChild variant="secondary">
            <Link href="/browse">Back to browse</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/browse"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to browse
        </Link>
      </div>

      <PageHeader
        title={listing.title}
        description={`Listed by ${listing.seller_display_name}`}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {listing.photos.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {listing.photos.map((photo) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-[10px] border border-line bg-surface"
                >
                  <img
                    src={photo.url}
                    alt={`${listing.title} (${photo.role})`}
                    className="h-72 w-full object-cover"
                  />
                  <div className="border-t border-line px-3 py-1.5 text-xs uppercase tracking-wide text-muted">
                    {photo.role}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center rounded-[10px] border border-line bg-surface text-sm text-muted">
              No photos uploaded
            </div>
          )}
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-[10px] border border-line bg-surface p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{listing.category}</Badge>
              <Badge variant="secondary">Size {listing.size}</Badge>
              <Badge variant="secondary">{listing.condition}</Badge>
              {listing.colour ? <Badge variant="outline">{listing.colour}</Badge> : null}
            </div>

            <p className="text-sm leading-relaxed text-ink">
              {listing.description || "No additional description provided."}
            </p>

            <div className="flex items-center gap-2 text-xs text-muted">
              <MapPin className="h-4 w-4" />
              <span>Approximate area: {listing.approximate_area ?? "Islamabad"}</span>
            </div>

            <div className="rounded-md border border-line bg-canvas p-3 text-xs text-muted flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{listing.condition_disclaimer}</span>
            </div>

            <div className="border-t border-line pt-4 space-y-2 text-sm">
              <div className="font-medium text-ink">Accepted offer types</div>
              <div className="flex flex-wrap gap-2">
                {listing.accepts_swaps ? (
                  <Badge variant="outline">Direct swap offers</Badge>
                ) : null}
                {listing.accepts_bids ? (
                  <Badge variant="outline">
                    Token bids (min {listing.starting_bid ?? 1} tokens)
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
