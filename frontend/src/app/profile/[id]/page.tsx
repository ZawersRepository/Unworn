"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck, Star } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { StitchedDivider } from "@/components/StitchedDivider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOCK_PUBLIC_PROFILES } from "@/lib/mocks/social-admin";
import { usePreviewStore } from "@/lib/mocks/store";

export default function PublicProfilePage() {
  const params = useParams<{ id: string }>();
  const { listings, toggleLike, toggleSave } = usePreviewStore();

  const profile =
    MOCK_PUBLIC_PROFILES[params.id] ?? MOCK_PUBLIC_PROFILES["seller-amara"];
  const sellerListings = listings.filter((l) => l.sellerId === profile.id);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to rack
          </Link>
        </Button>
        <Badge variant="outline">Preview data (not live)</Badge>
      </div>

      <PageHeader
        eyebrow="Member wardrobe"
        title={profile.displayName}
        description={profile.bio}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="sage">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.completedExchanges} completed exchanges
            </Badge>
            <Badge variant="gold" className="tabular-nums">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {profile.ratingAvg} rating
            </Badge>
          </div>
        }
      />

      <div className="flex items-center gap-2 text-sm text-muted">
        <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>
          {profile.city} • Member since {profile.joined}
        </span>
      </div>

      <StitchedDivider label="Active listings" />

      {sellerListings.length === 0 ? (
        <EmptyState
          title="No active listings"
          description="This preview profile does not have any active listings right now."
          action={
            <Button asChild variant="secondary">
              <Link href="/browse">Browse marketplace</Link>
            </Button>
          }
        />
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sellerListings.map((item) => (
            <ListingCard
              key={item.id}
              item={item}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
            />
          ))}
        </section>
      )}

      <StitchedDivider label="Community reviews" />

      <section className="grid gap-4 md:grid-cols-2">
        {profile.reviews.map((rev) => (
          <article
            key={rev.id}
            className="space-y-2.5 rounded-[10px] border border-line bg-surface p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">{rev.reviewerName}</p>
              <div className="flex items-center gap-0.5 text-token-gold" aria-label={`${rev.rating} out of 5 stars`}>
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ))}
              </div>
            </div>
            <p className="text-sm leading-relaxed text-ink">{rev.comment}</p>
            <p className="text-xs text-muted">
              {rev.garmentTitle} • {rev.date}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
