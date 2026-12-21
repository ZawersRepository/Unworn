"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftRight, Bookmark, Heart, MapPin, ShieldCheck, Shirt } from "lucide-react";

import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type GarmentCondition = "new" | "like_new" | "good" | "fair";

const CONDITION_LABELS: Record<GarmentCondition, string> = {
  new: "New with tags",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

const CATEGORY_LABELS: Record<string, string> = {
  tops: "Tops",
  bottoms: "Bottoms",
  outerwear: "Outerwear",
  dresses: "Dresses",
  dresses_traditional: "Dresses",
};

export interface ListingCardItem {
  id: string;
  title: string;
  size: string;
  condition: GarmentCondition;
  category: "tops" | "bottoms" | "outerwear" | "dresses" | "dresses_traditional";
  imageUrl: string;
  imageAlt: string;
  highestBidOrStart: number | null;
  acceptsBids: boolean;
  acceptsSwap: boolean;
  mutualMatch?: boolean;
  aiChecked?: boolean;
  likeCount: number;
  liked?: boolean;
  saved?: boolean;
  sellerName?: string;
  approximateArea?: string | null;
}

export interface ListingCardProps {
  item: ListingCardItem;
  href?: string;
  onToggleLike?: (id: string) => void;
  onToggleSave?: (id: string) => void;
  className?: string;
}

export function ListingCard({
  item,
  href = `/listings/${item.id}`,
  onToggleLike,
  onToggleSave,
  className,
}: ListingCardProps) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const showImage = Boolean(item.imageUrl) && !imgFailed;
  const hasActions = Boolean(onToggleLike || onToggleSave);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[10px] border border-line bg-surface transition-shadow duration-200 hover:shadow-md",
        className
      )}
    >
      {/* 4:5 Portrait Photograph */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-paper">
        <Link href={href} className="block h-full w-full focus-visible:outline-offset-[-2px]">
          {showImage ? (
            <img
              src={item.imageUrl}
              alt={item.imageAlt}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
              <Shirt className="h-8 w-8 opacity-50" aria-hidden="true" />
              <span className="text-xs">No photo</span>
            </div>
          )}
        </Link>

        {/* Top-left editorial signals */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {item.mutualMatch ? (
            <Badge variant="terracotta" className="bg-surface/95">
              Mutual match
            </Badge>
          ) : null}
          {item.aiChecked ? (
            <Badge variant="sage" className="bg-sage/95">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Checked
            </Badge>
          ) : null}
        </div>

        {/* Top-right action buttons (only rendered when handlers are provided) */}
        {hasActions ? (
          <div className="absolute right-2 top-2 flex flex-col gap-1.5">
            {onToggleLike ? (
              <button
                type="button"
                onClick={() => onToggleLike(item.id)}
                aria-label={item.liked ? `Unlike ${item.title}` : `Like ${item.title}`}
                aria-pressed={Boolean(item.liked)}
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/95 text-ink transition-colors hover:bg-paper cursor-pointer",
                  item.liked && "border-accent/40 text-accent"
                )}
              >
                <Heart
                  className="h-4 w-4"
                  fill={item.liked ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            ) : null}
            {onToggleSave ? (
              <button
                type="button"
                onClick={() => onToggleSave(item.id)}
                aria-label={
                  item.saved ? `Remove ${item.title} from wishlist` : `Save ${item.title} to wishlist`
                }
                aria-pressed={Boolean(item.saved)}
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface/95 text-ink transition-colors hover:bg-paper cursor-pointer",
                  item.saved && "border-primary/40 text-primary"
                )}
              >
                <Bookmark
                  className="h-4 w-4"
                  fill={item.saved ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="space-y-1.5">
          <Link
            href={href}
            className="line-clamp-2 text-sm font-medium leading-snug text-ink hover:text-primary"
          >
            {item.title}
          </Link>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{CATEGORY_LABELS[item.category] ?? item.category}</Badge>
            <Badge variant="outline">Size {item.size}</Badge>
            <Badge variant="default">{CONDITION_LABELS[item.condition]}</Badge>
          </div>
          {item.approximateArea ? (
            <p className="flex items-center gap-1 text-xs text-muted">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.approximateArea}</span>
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
          {item.acceptsBids && item.highestBidOrStart !== null ? (
            <TokenTag amount={item.highestBidOrStart} variant="compact" />
          ) : (
            <Badge variant="sage">
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              Swap open
            </Badge>
          )}

          <div className="flex items-center gap-2 text-xs text-muted tabular-nums">
            {item.acceptsBids && item.acceptsSwap ? (
              <span className="inline-flex items-center gap-1" title="Also open to swaps">
                <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                Swap
              </span>
            ) : null}
            {onToggleLike ? (
              <span aria-label={`${item.likeCount} likes`}>{item.likeCount} likes</span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
