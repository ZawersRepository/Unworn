"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  Bookmark,
  Coins,
  Flag,
  Heart,
  Maximize2,
  MapPin,
  Pencil,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { useMe } from "@/lib/api/hooks";
import {
  useListing,
  useReportListing,
  useToggleLike,
  useToggleWishlist,
  type ReportReason,
} from "@/lib/api/listings";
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
  const router = useRouter();
  const { toast } = useToast();
  const { data: me } = useMe();
  const listingId = params?.id ?? null;
  const { data: listing, isLoading, isError, error } = useListing(listingId);
  const toggleLike = useToggleLike();
  const toggleWishlist = useToggleWishlist();
  const reportListing = useReportListing();

  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [enlargedOpen, setEnlargedOpen] = React.useState(false);
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportReason, setReportReason] = React.useState<ReportReason>("misleading_condition");
  const [reportDetails, setReportDetails] = React.useState("");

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
  const isOwner = Boolean(me && listing.seller_id === me.id);
  const canEdit = isOwner && (listing.status === "draft" || listing.status === "active");

  async function handleToggleLike() {
    if (!me) {
      router.push(`/login?next=/listings/${listing!.id}`);
      return;
    }
    try {
      await toggleLike.mutateAsync({
        listingId: listing!.id,
        currentlyLiked: listing!.is_liked,
      });
    } catch (err) {
      toast({
        title: "Could not update like",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleToggleWishlist() {
    if (!me) {
      router.push(`/login?next=/listings/${listing!.id}`);
      return;
    }
    try {
      await toggleWishlist.mutateAsync({
        listingId: listing!.id,
        currentlySaved: listing!.is_saved,
      });
      toast({
        title: listing!.is_saved ? "Removed from wishlist" : "Saved to wishlist",
      });
    } catch (err) {
      toast({
        title: "Could not update wishlist",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!me) {
      router.push(`/login?next=/listings/${listing!.id}`);
      return;
    }
    try {
      await reportListing.mutateAsync({
        listingId: listing!.id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportOpen(false);
      setReportDetails("");
      toast({
        title: "Report submitted",
        description: "Thank you. Your report has been recorded for review.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not submit report",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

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
              <div className="flex flex-wrap items-center gap-2">
                {canEdit ? (
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/listings/${listing.id}/edit`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      {listing.status === "draft" ? "Edit draft" : "Edit listing"}
                    </Link>
                  </Button>
                ) : null}

                {!isOwner && listing.status === "active" ? (
                  <>
                    <Button
                      type="button"
                      variant={listing.is_liked ? "secondary" : "outline"}
                      size="sm"
                      onClick={handleToggleLike}
                      disabled={toggleLike.isPending}
                      aria-pressed={listing.is_liked}
                    >
                      <Heart
                        className={cn("h-4 w-4", listing.is_liked && "text-accent")}
                        fill={listing.is_liked ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">{listing.likes_count}</span>
                    </Button>
                    <Button
                      type="button"
                      variant={listing.is_saved ? "secondary" : "outline"}
                      size="sm"
                      onClick={handleToggleWishlist}
                      disabled={toggleWishlist.isPending}
                      aria-pressed={listing.is_saved}
                    >
                      <Bookmark
                        className={cn("h-4 w-4", listing.is_saved && "text-primary")}
                        fill={listing.is_saved ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                      {listing.is_saved ? "Saved" : "Save"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (!me) {
                          router.push(`/login?next=/listings/${listing.id}`);
                          return;
                        }
                        setReportOpen(true);
                      }}
                    >
                      <Flag className="h-4 w-4" aria-hidden="true" />
                      Report
                    </Button>
                  </>
                ) : (
                  <span className="text-xs text-muted tabular-nums">
                    {listing.likes_count} {listing.likes_count === 1 ? "like" : "likes"}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href={`/profile/${listing.seller_id}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground hover:opacity-90"
                  aria-label={`View ${listing.seller_display_name}'s profile`}
                >
                  {getInitials(listing.seller_display_name)}
                </Link>
                <div className="min-w-0">
                  <Link
                    href={`/profile/${listing.seller_id}`}
                    className="block truncate text-sm font-medium text-ink hover:text-primary hover:underline"
                  >
                    {listing.seller_display_name}
                  </Link>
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

      {/* Report listing dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report listing</DialogTitle>
            <DialogDescription>
              Let us know what is wrong with &ldquo;{listing.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReport} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="report-reason" className="block text-xs font-medium text-ink">
                Reason
              </label>
              <Select
                value={reportReason}
                onValueChange={(v) => setReportReason(v as ReportReason)}
              >
                <SelectTrigger id="report-reason">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="misleading_condition">Misleading condition</SelectItem>
                  <SelectItem value="counterfeit">Suspected counterfeit</SelectItem>
                  <SelectItem value="inappropriate">Inappropriate content</SelectItem>
                  <SelectItem value="spam">Spam or duplicate</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="report-details" className="block text-xs font-medium text-ink">
                Details (optional)
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={500}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Share any helpful context."
                className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={reportListing.isPending}>
                {reportListing.isPending ? "Submitting..." : "Submit report"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
