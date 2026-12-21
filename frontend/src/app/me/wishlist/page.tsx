"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookmarkX } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ListingCard, type GarmentCondition } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { useMe } from "@/lib/api/hooks";
import {
  useToggleLike,
  useToggleWishlist,
  useWishlist,
  type ListingSummary,
} from "@/lib/api/listings";

function toCardCondition(cond: ListingSummary["condition"]): GarmentCondition {
  switch (cond) {
    case "New":
      return "new";
    case "Like New":
      return "like_new";
    case "Good":
      return "good";
    default:
      return "fair";
  }
}

export default function WishlistPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { data: me, isLoading: meLoading } = useMe();
  const { data: wishlist, isLoading, isError, error } = useWishlist(Boolean(me));
  const toggleLike = useToggleLike();
  const toggleWishlist = useToggleWishlist();

  async function handleToggleLike(listingId: string, currentlyLiked: boolean) {
    try {
      await toggleLike.mutateAsync({ listingId, currentlyLiked });
    } catch (err) {
      toast({
        title: "Could not update like",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleRemove(listingId: string, title: string) {
    try {
      await toggleWishlist.mutateAsync({ listingId, currentlySaved: true });
      toast({
        title: "Removed from wishlist",
        description: `"${title}" was removed from your saved items.`,
      });
    } catch (err) {
      toast({
        title: "Could not update wishlist",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  if (meLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <EmptyState
        title="Sign in to view your wishlist"
        description="Your saved garments are private and linked to your Unworn account."
        action={
          <Button onClick={() => router.push("/login?next=/me/wishlist")}>
            Sign in
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Saved pieces"
        title="Your wishlist"
        description="Garments saved to your account. Only you can see this list."
        action={
          wishlist && wishlist.length > 0 ? (
            <Badge variant="outline" className="tabular-nums">
              {wishlist.length} {wishlist.length === 1 ? "saved" : "saved"}
            </Badge>
          ) : null
        }
      />

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load wishlist"
          description={error instanceof Error ? error.message : "Please try again."}
          action={
            <Button asChild variant="secondary">
              <Link href="/browse">Browse garments</Link>
            </Button>
          }
        />
      ) : !wishlist || wishlist.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save garments you want to watch before making a swap offer or placing a bid."
          action={
            <Button asChild>
              <Link href="/browse">Browse garments</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((entry) => {
            const item = entry.listing;
            return (
              <div key={entry.listing_id} className="space-y-2">
                {!entry.is_available ? (
                  <div className="flex items-center justify-between rounded-[8px] border border-warning/40 bg-token-gold-soft px-3 py-1.5 text-xs text-ink">
                    <span>Unavailable ({item.status.replace("_", " ")})</span>
                    <button
                      type="button"
                      onClick={() => handleRemove(entry.listing_id, item.title)}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer"
                    >
                      <BookmarkX className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                ) : null}
                <ListingCard
                  item={{
                    id: item.id,
                    title: item.title,
                    category: item.category,
                    size: item.size,
                    condition: toCardCondition(item.condition),
                    approximateArea: item.approximate_area,
                    imageUrl: item.main_photo_url ?? "",
                    imageAlt: item.title,
                    acceptsSwap: item.accepts_swaps,
                    acceptsBids: item.accepts_bids,
                    highestBidOrStart: item.starting_bid ?? null,
                    sellerName: item.seller_display_name,
                    likeCount: item.likes_count,
                    liked: item.is_liked,
                    saved: true,
                  }}
                  href={entry.is_available ? `/listings/${item.id}` : "#"}
                  onToggleLike={
                    entry.is_available
                      ? () => handleToggleLike(item.id, item.is_liked)
                      : undefined
                  }
                  onToggleSave={() => handleRemove(entry.listing_id, item.title)}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
