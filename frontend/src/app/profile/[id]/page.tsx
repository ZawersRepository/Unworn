"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ListingCard, type GarmentCondition } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { StitchedDivider } from "@/components/StitchedDivider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { useMe } from "@/lib/api/hooks";
import {
  usePublicProfile,
  useToggleLike,
  useToggleWishlist,
  type ListingSummary,
} from "@/lib/api/listings";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

function formatJoined(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long" });
}

export default function PublicProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { data: me } = useMe();
  const userId = params?.id ?? null;
  const { data: profile, isLoading, isError, error } = usePublicProfile(userId);
  const toggleLike = useToggleLike();
  const toggleWishlist = useToggleWishlist();

  async function handleToggleLike(listingId: string, currentlyLiked: boolean) {
    if (!me) {
      router.push(`/login?next=/profile/${userId}`);
      return;
    }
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

  async function handleToggleSave(listingId: string, currentlySaved: boolean) {
    if (!me) {
      router.push(`/login?next=/profile/${userId}`);
      return;
    }
    try {
      await toggleWishlist.mutateAsync({ listingId, currentlySaved });
      toast({
        title: currentlySaved ? "Removed from wishlist" : "Saved to wishlist",
      });
    } catch (err) {
      toast({
        title: "Could not update wishlist",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-16 w-2/3" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <EmptyState
        title="Profile not found"
        description={
          error instanceof Error
            ? error.message
            : "This member profile could not be found."
        }
        action={
          <Button asChild variant="secondary">
            <Link href="/browse">Back to browse</Link>
          </Button>
        }
      />
    );
  }

  const isOwnProfile = Boolean(me && me.id === profile.id);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to rack
          </Link>
        </Button>
        {isOwnProfile ? (
          <Button variant="secondary" size="sm" asChild>
            <Link href="/me">Edit my profile</Link>
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {profile.avatar_path ? (
          <img
            src={profile.avatar_path}
            alt={profile.display_name}
            className="h-20 w-20 shrink-0 rounded-full border border-line object-cover"
          />
        ) : (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
            {getInitials(profile.display_name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <PageHeader
            eyebrow="Member wardrobe"
            title={profile.display_name}
            description={profile.bio || "No bio added yet."}
            action={
              <Badge variant="outline" className="tabular-nums">
                {profile.active_listings.length}{" "}
                {profile.active_listings.length === 1 ? "active listing" : "active listings"}
              </Badge>
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
        {profile.city ? (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            {profile.city}
          </span>
        ) : null}
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
          Joined {formatJoined(profile.joined_at)}
        </span>
      </div>

      <StitchedDivider label="Active listings" />

      {profile.active_listings.length === 0 ? (
        <EmptyState
          title="No active listings"
          description="This member does not have any active listings right now."
          action={
            <Button asChild variant="secondary">
              <Link href="/browse">Browse marketplace</Link>
            </Button>
          }
        />
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {profile.active_listings.map((item) => (
            <ListingCard
              key={item.id}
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
                saved: item.is_saved,
              }}
              onToggleLike={
                isOwnProfile
                  ? undefined
                  : () => handleToggleLike(item.id, item.is_liked)
              }
              onToggleSave={
                isOwnProfile
                  ? undefined
                  : () => handleToggleSave(item.id, item.is_saved)
              }
            />
          ))}
        </section>
      )}
    </div>
  );
}
