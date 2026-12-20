"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  Bookmark,
  Heart,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { GarmentPassport } from "@/components/GarmentPassport";
import { ImpactRibbon } from "@/components/ImpactRibbon";
import { StatusBadge } from "@/components/StatusBadge";
import { StitchedDivider } from "@/components/StitchedDivider";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { usePreviewStore } from "@/lib/mocks/store";
import { cn } from "@/lib/utils";

const CONDITION_LABEL: Record<string, string> = {
  new: "New with tags",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const {
    listings,
    bids,
    swapOffers,
    wallet,
    toggleLike,
    toggleSave,
    placeOrRaiseBid,
    withdrawBid,
    createSwapOffer,
    acceptBid,
    acceptSwapOffer,
  } = usePreviewStore();

  const listing = listings.find((l) => l.id === params.id);
  const [activePhotoIndex, setActivePhotoIndex] = React.useState(0);
  const [showAiDisclaimer, setShowAiDisclaimer] = React.useState(false);

  const listingBids = React.useMemo(
    () =>
      bids
        .filter((b) => b.listingId === params.id)
        .sort((a, b) => b.amount - a.amount),
    [bids, params.id]
  );

  const listingSwaps = React.useMemo(
    () => swapOffers.filter((s) => s.listingId === params.id),
    [params.id, swapOffers]
  );

  const myActiveBid = listingBids.find(
    (b) => b.bidderId === "current-user" && b.status === "active"
  );
  const myActiveListings = listings.filter(
    (l) => l.sellerId === "current-user" && l.status === "published" && l.id !== params.id
  );

  const floor = listing ? listing.minBid ?? listing.startingBid ?? 1 : 1;
  const [bidAmount, setBidAmount] = React.useState<string>(() =>
    String(myActiveBid ? myActiveBid.amount + 4 : floor)
  );
  const [swapDialogOpen, setSwapDialogOpen] = React.useState(false);
  const [selectedSwapId, setSelectedSwapId] = React.useState<string>(
    myActiveListings[0]?.id ?? ""
  );
  const [acceptTarget, setAcceptTarget] = React.useState<{
    kind: "bid" | "swap";
    id: string;
    label: string;
  } | null>(null);

  React.useEffect(() => {
    if (!selectedSwapId && myActiveListings[0]?.id) {
      setSelectedSwapId(myActiveListings[0].id);
    }
  }, [myActiveListings, selectedSwapId]);

  if (!listing) {
    return (
      <EmptyState
        title="Garment not found"
        description="This listing may have been exchanged or removed from the rack."
        action={
          <Button asChild>
            <Link href="/browse">Back to Browse</Link>
          </Button>
        }
      />
    );
  }

  const isSeller = listing.sellerId === "current-user";
  const numericBid = Number(bidAmount) || 0;
  const requiredDelta = myActiveBid ? numericBid - myActiveBid.amount : numericBid;
  const overspend = requiredDelta > wallet.available;

  function handlePlaceBid(e: React.FormEvent) {
    e.preventDefault();
    if (!listing) return;
    const result = placeOrRaiseBid(listing.id, numericBid);
    toast({
      title: result.ok ? "Offer updated" : "Could not place bid",
      description: result.message,
      variant: result.ok ? "success" : "destructive",
    });
  }

  function handleSendSwap() {
    if (!listing) return;
    const result = createSwapOffer(listing.id, selectedSwapId);
    toast({
      title: result.ok ? "Swap offer sent" : "Cannot send swap",
      description: result.message,
      variant: result.ok ? "success" : "destructive",
    });
    if (result.ok) setSwapDialogOpen(false);
  }

  function handleConfirmAccept() {
    if (!acceptTarget) return;
    const outcome =
      acceptTarget.kind === "bid"
        ? acceptBid(acceptTarget.id)
        : acceptSwapOffer(acceptTarget.id);
    toast({
      title: outcome.exchangeId ? "Exchange started" : "Could not accept",
      description: outcome.message,
      variant: outcome.exchangeId ? "success" : "destructive",
    });
    setAcceptTarget(null);
    if (outcome.exchangeId) {
      router.push(`/exchanges/${outcome.exchangeId}`);
    }
  }

  const photos = listing.images.length > 0 ? listing.images : [listing.imageUrl];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to rack
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <StatusBadge status={listing.status} />
          <Badge variant="outline">Preview data</Badge>
        </div>
      </div>

      {/* Terracotta Mutual Match Banner */}
      {listing.mutualMatch ? (
        <div
          role="region"
          aria-label="Mutual swap match"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-ink"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              <strong className="text-accent">Mutual match:</strong> {listing.sellerName} is
              looking for pieces that match your active wardrobe.
            </span>
          </div>
          {listing.acceptsSwap && !isSeller ? (
            <Button size="sm" variant="accent" onClick={() => setSwapDialogOpen(true)}>
              Propose direct swap
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Photo Gallery + Details + Passport + Impact */}
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-3">
            <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <img
                src={photos[activePhotoIndex]}
                alt={`${listing.imageAlt} — photo ${activePhotoIndex + 1} of ${photos.length}`}
                className="aspect-[4/5] w-full object-cover"
              />
            </div>

            {photos.length > 1 ? (
              <div className="flex gap-3">
                {photos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    aria-pressed={activePhotoIndex === idx}
                    className={cn(
                      "overflow-hidden rounded-[8px] border transition-colors cursor-pointer",
                      activePhotoIndex === idx
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-line opacity-75 hover:opacity-100"
                    )}
                  >
                    <img
                      src={src}
                      alt={`${listing.title} thumbnail ${idx + 1}`}
                      className="h-20 w-16 object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Item details */}
          <div className="space-y-5 rounded-[10px] border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Size {listing.size}</Badge>
                  <Badge variant="default">{CONDITION_LABEL[listing.condition]}</Badge>
                  {listing.aiChecked ? (
                    <button
                      type="button"
                      onClick={() => setShowAiDisclaimer((v) => !v)}
                      aria-expanded={showAiDisclaimer}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-sage px-2.5 py-0.5 text-xs font-medium text-primary cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      AI-checked
                      <Info className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <h1 className="font-heading text-3xl font-medium text-ink">
                  {listing.title}
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleLike(listing.id)}
                  aria-pressed={Boolean(listing.liked)}
                >
                  <Heart
                    className={cn("h-4 w-4", listing.liked && "text-accent")}
                    fill={listing.liked ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">{listing.likeCount}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleSave(listing.id)}
                  aria-pressed={Boolean(listing.saved)}
                >
                  <Bookmark
                    className={cn("h-4 w-4", listing.saved && "text-primary")}
                    fill={listing.saved ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  {listing.saved ? "Saved" : "Save"}
                </Button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-ink">{listing.description}</p>

            {/* Seller card */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <Link
                href={`/profile/${listing.sellerId}`}
                className="flex items-center gap-3 hover:opacity-90"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {listing.sellerAvatarInitials}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">{listing.sellerName}</p>
                  <p className="flex items-center gap-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {listing.city}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="h-3 w-3 text-token-gold" aria-hidden="true" />
                      {listing.sellerRating} ({listing.sellerExchanges} exchanges)
                    </span>
                  </p>
                </div>
              </Link>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/profile/${listing.sellerId}`}>Seller profile</Link>
              </Button>
            </div>
          </div>

          <ImpactRibbon
            co2KgLow={listing.impact.co2KgLow}
            co2KgHigh={listing.impact.co2KgHigh}
            waterLitersLow={listing.impact.waterLitersLow}
            waterLitersHigh={listing.impact.waterLitersHigh}
            source={listing.impact.source}
          />

          <GarmentPassport
            owners={listing.passport}
            reuseCount={Math.max(0, listing.passport.length - 1)}
            garmentCode={`UW-${listing.id.slice(0, 6).toUpperCase()}`}
          />
        </div>

        {/* Right: Sticky Offers Panel */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-[10px] border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  Offers &amp; escrow
                </p>
                <h2 className="font-heading text-2xl font-medium text-ink">
                  {listing.acceptsBids ? "Place a bid or swap" : "Direct swap open"}
                </h2>
              </div>
              {listing.highestBidOrStart !== null ? (
                <TokenTag amount={listing.highestBidOrStart} />
              ) : (
                <Badge variant="sage">Swap only</Badge>
              )}
            </div>

            {listing.status !== "published" ? (
              <div className="rounded-[10px] border border-warning/35 bg-token-gold-soft p-4 text-sm text-ink">
                This garment is currently <strong>{listing.status}</strong> and no longer accepting
                new offers.
              </div>
            ) : null}

            {/* Bid form for buyer */}
            {!isSeller && listing.status === "published" && listing.acceptsBids ? (
              <form onSubmit={handlePlaceBid} className="space-y-3">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>
                    Min bid: <strong className="text-ink tabular-nums">{floor} tok</strong>
                  </span>
                  <span>
                    Available:{" "}
                    <strong className="text-primary tabular-nums">{wallet.available} tok</strong>
                  </span>
                </div>

                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={myActiveBid ? myActiveBid.amount + 1 : floor}
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    aria-label="Bid amount in tokens"
                    className="tabular-nums"
                  />
                  <Button type="submit" disabled={overspend}>
                    {myActiveBid ? "Raise bid" : "Place bid"}
                  </Button>
                </div>

                {myActiveBid ? (
                  <p className="text-xs text-muted">
                    You have an active bid of{" "}
                    <strong className="text-ink tabular-nums">{myActiveBid.amount} tok</strong>.
                    Raising holds only the difference (+{Math.max(0, requiredDelta)} tok) and
                    restarts the 72h window.
                  </p>
                ) : null}

                {overspend ? (
                  <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Not enough available tokens. Need {requiredDelta} more to place this bid.
                  </p>
                ) : null}
              </form>
            ) : null}

            {/* Swap offer CTA */}
            {!isSeller && listing.status === "published" && listing.acceptsSwap ? (
              <Dialog open={swapDialogOpen} onOpenChange={setSwapDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="secondary" className="w-full">
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                    Make a swap offer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Propose a direct wardrobe swap</DialogTitle>
                    <DialogDescription>
                      Choose one of your active listings to offer for {listing.title}. No tokens
                      are spent in a swap.
                    </DialogDescription>
                  </DialogHeader>
                  {myActiveListings.length === 0 ? (
                    <p className="text-sm text-muted">
                      You have no active listings to offer yet. Publish a garment first.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {myActiveListings.map((mine) => (
                        <label
                          key={mine.id}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-[10px] border p-3 transition-colors",
                            selectedSwapId === mine.id
                              ? "border-primary bg-sage/50"
                              : "border-line bg-paper"
                          )}
                        >
                          <input
                            type="radio"
                            name="swap-listing"
                            checked={selectedSwapId === mine.id}
                            onChange={() => setSelectedSwapId(mine.id)}
                            className="accent-[#1F4D3A]"
                          />
                          <img
                            src={mine.imageUrl}
                            alt={mine.imageAlt}
                            className="h-14 w-11 rounded-[6px] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">{mine.title}</p>
                            <p className="text-xs text-muted">
                              Size {mine.size} • {CONDITION_LABEL[mine.condition]}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                  <DialogFooter>
                    <Button variant="secondary" onClick={() => setSwapDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSendSwap}
                      disabled={myActiveListings.length === 0}
                    >
                      Send swap offer
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}

            <StitchedDivider className="my-2" />

            <Tabs defaultValue="bids">
              <TabsList className="w-full">
                <TabsTrigger value="bids" className="flex-1">
                  Public bids ({listingBids.length})
                </TabsTrigger>
                <TabsTrigger value="swaps" className="flex-1">
                  Swaps ({listingSwaps.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="bids" className="space-y-2.5">
                {listingBids.length === 0 ? (
                  <p className="rounded-[10px] border border-dashed border-line p-4 text-center text-xs text-muted">
                    No token bids yet.
                  </p>
                ) : (
                  listingBids.map((bid) => (
                    <div
                      key={bid.id}
                      className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-paper p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-ink">
                            {bid.bidderName}
                          </span>
                          <StatusBadge status={bid.status} />
                        </div>
                        <p className="text-xs text-muted tabular-nums">
                          {bid.status === "active"
                            ? `Expires in ${bid.expiresAtHours}h`
                            : bid.createdAt}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <TokenTag amount={bid.amount} variant="compact" />
                        {bid.bidderId === "current-user" && bid.status === "active" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => withdrawBid(bid.id)}
                          >
                            Withdraw
                          </Button>
                        ) : null}
                        {isSeller &&
                        bid.status === "active" &&
                        listing.status === "published" ? (
                          <Button
                            size="sm"
                            onClick={() =>
                              setAcceptTarget({
                                kind: "bid",
                                id: bid.id,
                                label: `${bid.bidderName}'s bid of ${bid.amount} tokens`,
                              })
                            }
                          >
                            Accept
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="swaps" className="space-y-2.5">
                {listingSwaps.length === 0 ? (
                  <p className="rounded-[10px] border border-dashed border-line p-4 text-center text-xs text-muted">
                    No swap offers on this piece yet.
                  </p>
                ) : (
                  listingSwaps.map((swap) => (
                    <div
                      key={swap.id}
                      className="flex items-center justify-between gap-3 rounded-[10px] border border-line bg-paper p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={swap.offeredListingImage}
                          alt={swap.offeredListingTitle}
                          className="h-12 w-10 shrink-0 rounded-[6px] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">
                            {swap.offeredListingTitle}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted">{swap.offererName}</span>
                            <StatusBadge status={swap.status} />
                          </div>
                        </div>
                      </div>
                      {isSeller &&
                      (swap.status === "requested" || swap.status === "item_selected") &&
                      listing.status === "published" ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            setAcceptTarget({
                              kind: "swap",
                              id: swap.id,
                              label: `${swap.offererName}'s swap (${swap.offeredListingTitle})`,
                            })
                          }
                        >
                          Accept
                        </Button>
                      ) : null}
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          </div>
        </aside>
      </div>

      {/* Seller accept confirmation dialog */}
      <Dialog open={Boolean(acceptTarget)} onOpenChange={(o) => !o && setAcceptTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept {acceptTarget?.label}?</DialogTitle>
            <DialogDescription>
              Accepting reserves this listing and opens an exchange. Every other active bid and
              swap offer will be automatically cancelled and held tokens released immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setAcceptTarget(null)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmAccept}>Accept &amp; create exchange</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
