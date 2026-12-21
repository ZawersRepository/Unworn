"use client";

import Link from "next/link";

import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePreviewStore } from "@/lib/mocks/store";

export default function WishlistPage() {
  const { listings, toggleLike, toggleSave } = usePreviewStore();
  const savedItems = listings.filter((item) => item.saved);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Saved pieces"
        title="Your wishlist"
        description="Garments bookmarked in this session. Persistent wishlist storage is not yet connected to the backend."
        action={<Badge variant="outline">Preview (session-only)</Badge>}
      />

      {savedItems.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save garments you want to watch before placing a bid or sending a swap offer."
          action={
            <Button asChild>
              <Link href="/browse">Browse garments</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedItems.map((item) => (
            <ListingCard
              key={item.id}
              item={item}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
