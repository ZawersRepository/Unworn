"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  Coins,
  Maximize2,
  MapPin,
  ShieldAlert,
  Shirt,
  Tag,
} from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge, type UnwornStatus } from "@/components/StatusBadge";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useListing } from "@/lib/api/listings";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  tops: "Tops & knitwear",
  bottoms: "Bottoms & denim",
  outerwear: "Outerwear",
  dresses: "Dresses & traditional",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toListingBadgeStatus(status: string): UnwornStatus {
  if (status === "active") return "published";
  if (
    status === "draft" ||
    status === "in_exchange" ||
    status === "exchanged" ||
    status === "removed"
  ) {
    return status;
  }
  return "published";
}

function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const listingId = params?.id ?? null;
  const { data: listing, isLoading, isError, error } = useListing(listingId);

  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [enlargedOpen, setEnlargedOpen] = React.useState(false);

  const photos = React.useMemo(() => {
    if (!listing) return [];
    const ordered = [...(listing.photos ?? [])].sort((a, b) => a.position - b.position);
    if (ordered.length > 0) return ordered;
    return listing.main_photo_url
      ? [{ id: "main", url: listing.main_photo_url, role: "front", position: 0 }]
      : [];
  }, [listing]);

  React.useEffect(() => {
    setSelectedIndex(0);
  }, [listing?.id]);

  const activePhoto = photos[selectedIndex] ?? photos[0] ?? null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-2/3" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <Skeleton className="aspect-[4/5] w-full max-h-[520px] rounded-[10px]" />
            <div className="grid grid-cols-4 gap-2">
              <Skeleton className="h-20 rounded-[8px]" />
              <Skeleton className="h-20 rounded-[8px]" />
            </div>
          </div>
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-72 w-full rounded-[10px]" />
          </div>
        </div>
      </div>
    );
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
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href="/browse">Back to browse</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/swipe">Open swipe mode</Link>
            </Button>
          </div>
        }
      />
    );
  }

  const publishedDate = formatDate(listing.published_at ?? listing.created_at);
  const categoryLabel = CATEGORY_LABELS[listing.category] ?? listing.category;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Link
            href="/browse"
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to browse
          </Link>
          <span className="text-line" aria-hidden="true">
            |
          </span>
          <Link
            href="/swipe"
            className="text-sm text-muted hover:text-ink"
          >
            Swipe mode
          </Link>
        </div>
        <StatusBadge status={toListingBadgeStatus(listing.status)} />
      </div>

      <PageHeader
        eyebrow={categoryLabel}
        title={listing.title}
        description={
          publishedDate
            ? `Listed by ${listing.seller_display_name} • Posted ${publishedDate}`
            : `Listed by ${listing.seller_display_name}`
        }
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Photo gallery */}
        <div className="space-y-3 lg:col-span-7">
          {activePhoto ? (
            <>
              <div className="group relative overflow-hidden rounded-[10px] border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setEnlargedOpen(true)}
                  className="block w-full text-left cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  aria-label={`Enlarge photo ${selectedIndex + 1} of ${photos.length} (${activePhoto.role})`}
                >
                  <img
                    src={activePhoto.url}
                    alt={`${listing.title} (${activePhoto.role})`}
                    className="h-[420px] w-full object-cover sm:h-[520px]"
                  />
                </button>
                <div className="pointer-events-none absolute left-3 top-3">
                  <Badge variant="default" className="bg-surface/95 uppercase tracking-wide">
                    {activePhoto.role}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => setEnlargedOpen(true)}
                  aria-label="Open enlarged photo"
                  className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface/95 text-ink transition-colors hover:bg-paper cursor-pointer"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {photos.length > 1 ? (
                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                  {photos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={`View photo ${idx + 1} (${photo.role})`}
                      aria-current={idx === selectedIndex ? "true" : undefined}
                      className={cn(
                        "overflow-hidden rounded-[8px] border bg-surface transition-all cursor-pointer",
                        idx === selectedIndex
                          ? "border-primary ring-2 ring-primary/25"
                          : "border-line hover:border-ink/40"
                      )}
                    >
                      <img
                        src={photo.url}
                        alt={`${listing.title} thumbnail ${idx + 1}`}
                        className="h-16 w-full object-cover sm:h-20"
                      />
                      <span className="block border-t border-line px-1 py-0.5 text-[10px] uppercase tracking-wide text-muted">
                        {photo.role}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex h-80 flex-col items-center justify-center gap-2 rounded-[10px] border border-line bg-surface text-sm text-muted">
              <Shirt className="h-8 w-8 opacity-50" aria-hidden="true" />
              <span>No photos uploaded</span>
            </div>
          )}
        </div>

        {/* Listing info & seller card */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-[10px] border border-line bg-surface p-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{categoryLabel}</Badge>
              <Badge variant="outline">Size {listing.size}</Badge>
              <Badge variant="default">{listing.condition}</Badge>
              {listing.colour ? <Badge variant="outline">{listing.colour}</Badge> : null}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Description
              </h2>
              <p className="text-sm leading-relaxed text-ink whitespace-pre-line">
                {listing.description || "No additional description provided."}
              </p>
            </div>

            <div className="border-t border-line pt-4 space-y-3">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Accepted offer types
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {listing.accepts_swaps ? (
                  <Badge variant="sage">
                    <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                    Direct swap offers
                  </Badge>
                ) : null}
                {listing.accepts_bids ? (
                  <div className="inline-flex items-center gap-2">
                    <Badge variant="outline">
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      Token bids
                    </Badge>
                    <TokenTag amount={listing.starting_bid ?? 1} variant="compact" />
                  </div>
                ) : null}
              </div>
              {listing.status !== "active" ? (
                <p className="text-xs text-muted">
                  This listing is no longer active and cannot receive new offers.
                </p>
              ) : (
                <p className="text-xs text-muted flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Direct bid and swap offer submission will be enabled in the exchange module.</span>
                </p>
              )}
            </div>

            <div className="border-t border-line pt-4 space-y-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {getInitials(listing.seller_display_name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {listing.seller_display_name}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Approximate area: {listing.approximate_area ?? "Islamabad"}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-line bg-canvas p-3 text-xs text-muted flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{listing.condition_disclaimer}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Enlarged photo dialog */}
      <Dialog open={enlargedOpen} onOpenChange={setEnlargedOpen}>
        <DialogContent className="max-w-3xl p-4 sm:p-5">
          <DialogHeader>
            <DialogTitle>{listing.title}</DialogTitle>
            <DialogDescription>
              Photo {selectedIndex + 1} of {photos.length} • {activePhoto?.role ?? "front"}
            </DialogDescription>
          </DialogHeader>
          {activePhoto ? (
            <div className="overflow-hidden rounded-[8px] border border-line bg-paper">
              <img
                src={activePhoto.url}
                alt={`${listing.title} (${activePhoto.role})`}
                className="max-h-[75vh] w-full object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
