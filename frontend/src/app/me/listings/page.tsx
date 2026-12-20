"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePreviewStore } from "@/lib/mocks/store";

export default function MyListingsPage() {
  const { listings, bids, swapOffers } = usePreviewStore();
  const mine = listings.filter((item) => item.sellerId === "current-user");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your wardrobe"
        title="My listings"
        description="Manage garments you have listed, inspect incoming offers, or add a new piece."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="outline">Preview data</Badge>
            <Button asChild>
              <Link href="/sell">
                <Plus className="h-4 w-4" aria-hidden="true" />
                List a garment
              </Link>
            </Button>
          </div>
        }
      />

      {mine.length === 0 ? (
        <EmptyState
          title="No listings published yet"
          description="Publish garments from your closet to trade via direct swaps or token bids."
          action={
            <Button asChild>
              <Link href="/sell">Create your first listing</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {mine.map((item) => {
            const openBids = bids.filter(
              (b) => b.listingId === item.id && b.status === "active"
            ).length;
            const openSwaps = swapOffers.filter(
              (s) =>
                s.listingId === item.id &&
                (s.status === "requested" || s.status === "item_selected")
            ).length;

            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    className="h-24 w-20 shrink-0 rounded-[8px] object-cover"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/listing/${item.id}`}
                        className="font-heading text-lg font-medium text-ink hover:text-primary"
                      >
                        {item.title}
                      </Link>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-xs text-muted">
                      Size {item.size} • {item.condition.replace("_", " ")} •{" "}
                      <span className="tabular-nums">
                        {openBids} active bids, {openSwaps} swap offers
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  {item.highestBidOrStart !== null ? (
                    <TokenTag amount={item.highestBidOrStart} />
                  ) : (
                    <Badge variant="sage">Swap only</Badge>
                  )}
                  <Button variant="secondary" size="sm" asChild>
                    <Link href={`/listing/${item.id}`}>View offers</Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
