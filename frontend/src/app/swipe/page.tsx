"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ArrowLeftRight, Bookmark, Coins, Heart, LayoutGrid, RotateCcw, Undo2, X } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useListings, type ListingSummary } from "@/lib/api/listings";

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function SwipePage() {
  const router = useRouter();
  const { toast } = useToast();
  const { data, isLoading, isError, error } = useListings({
    page: 1,
    page_size: 50,
  });

  const [shuffleSeed, setShuffleSeed] = React.useState(0);
  const deck: ListingSummary[] = React.useMemo(() => {
    if (!data?.items?.length) return [];
    return shuffle(data.items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.items, shuffleSeed]);

  const [index, setIndex] = React.useState(0);
  const [photoIndex, setPhotoIndex] = React.useState(0);
  const current = deck[index];

  React.useEffect(() => {
    setPhotoIndex(0);
  }, [current?.id]);

  const photos = React.useMemo(() => {
    if (!current) return [];
    const ordered = [...(current.photos ?? [])].sort(
      (a, b) => a.position - b.position
    );
    if (ordered.length > 0) return ordered;
    return current.main_photo_url
      ? [{ id: "main", url: current.main_photo_url, role: "front" as const, position: 0 }]
      : [];
  }, [current]);

  const handleAction = React.useCallback(
    (action: "pass" | "like" | "save" | "inspect") => {
      if (!current) return;
      if (action === "like") {
        toast({
          title: `Liked ${current.title}`,
          description: "Session preview only — likes are not yet persisted.",
        });
        setIndex((i) => i + 1);
      } else if (action === "save") {
        toast({
          title: `Saved ${current.title}`,
          description: "Session preview only — wishlist persistence is not yet connected.",
        });
        setIndex((i) => i + 1);
      } else if (action === "pass") {
        setIndex((i) => i + 1);
      } else if (action === "inspect") {
        router.push(`/listings/${current.id}`);
      }
    },
    [current, router, toast]
  );

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleAction("pass");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleAction("like");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        handleAction("save");
      } else if (e.key === "Enter" && current) {
        e.preventDefault();
        handleAction("inspect");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current, handleAction]);

  function onDragEnd(_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.x > 90) {
      handleAction("like");
    } else if (info.offset.x < -90) {
      handleAction("pass");
    }
  }

  function handleRestart() {
    setIndex(0);
    setShuffleSeed((s) => s + 1);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        eyebrow="Quick rack discovery"
        title="Swipe mode"
        description="Drag or use arrow keys: Left to pass, Right to like, Up to save, Enter to open listing. Like and save are session-only preview actions."
        action={
          <div className="flex items-center gap-2">
            {deck.length > 0 && current ? (
              <Badge variant="outline" className="tabular-nums">
                {Math.max(0, deck.length - index)} left
              </Badge>
            ) : null}
            <Button variant="secondary" size="sm" asChild>
              <Link href="/browse">
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                Grid view
              </Link>
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="py-20 text-center text-sm text-muted">Loading listings...</div>
      ) : isError ? (
        <EmptyState
          title="Could not load listings"
          description={
            error instanceof Error
              ? error.message
              : "Check that the backend API and PostgreSQL database are running."
          }
          action={
            <Button variant="secondary" asChild>
              <Link href="/browse">Go to Browse</Link>
            </Button>
          }
        />
      ) : !current ? (
        <EmptyState
          title={
            deck.length === 0
              ? "No active listings yet"
              : "You have reached the end of the rack"
          }
          description={
            deck.length === 0
              ? "Publish a listing or seed demo data to populate the marketplace."
              : "Restart to shuffle the rack again or head to Browse to filter by exact size and category."
          }
          action={
            <div className="flex gap-3">
              {deck.length > 0 && (
                <Button onClick={handleRestart}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Restart stack
                </Button>
              )}
              <Button variant="secondary" asChild>
                <Link href="/browse">Browse all</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="relative h-[500px] w-full">
            <AnimatePresence mode="popLayout">
              <motion.article
                key={current.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={onDragEnd}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, x: 180, rotate: 8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex h-full cursor-grab flex-col overflow-hidden rounded-[10px] border border-line bg-surface active:cursor-grabbing"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (photos.length > 1) {
                      setPhotoIndex((photoPosition) =>
                        (photoPosition + 1) % photos.length
                      );
                    }
                  }}
                  className="relative flex-1 cursor-pointer bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      event.stopPropagation();
                      if (photos.length > 1) {
                        setPhotoIndex((photoPosition) =>
                          (photoPosition + 1) % photos.length
                        );
                      }
                    }
                  }}
                  aria-label={
                    photos.length > 1
                      ? `Show next photo for ${current.title}`
                      : `Photo for ${current.title}`
                  }
                >
                  {photos.length > 0 ? (
                    <img
                      key={photos[photoIndex]?.id ?? photoIndex}
                      src={photos[photoIndex]?.url ?? ""}
                      alt={`${current.title} — ${photos[photoIndex]?.role ?? "photo"}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-muted">
                      No photo
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    {current.accepts_bids && <Badge variant="default">Bids</Badge>}
                    {current.accepts_swaps && <Badge variant="sage">Swap</Badge>}
                  </div>
                  {photos.length > 1 ? (
                    <div
                      className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 rounded-full bg-ink/55 px-3 py-2"
                      aria-label={`Photo ${photoIndex + 1} of ${photos.length}`}
                    >
                      {photos.map((photo, dotIndex) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setPhotoIndex(dotIndex);
                          }}
                          className={`h-2 w-2 rounded-full transition-all ${
                            dotIndex === photoIndex
                              ? "w-4 bg-white"
                              : "bg-white/55 hover:bg-white/80"
                          }`}
                          aria-label={`Show photo ${dotIndex + 1} of ${photos.length}`}
                          aria-current={dotIndex === photoIndex ? "true" : undefined}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/listings/${current.id}`}
                        className="font-heading text-lg font-medium text-ink hover:text-primary"
                      >
                        {current.title}
                      </Link>
                      <p className="text-xs text-muted">
                        Size {current.size} • {current.condition} •{" "}
                        <span className="capitalize">{current.category}</span>
                      </p>
                      <p className="text-xs text-muted">
                        by {current.seller_display_name}
                        {current.approximate_area ? ` • ${current.approximate_area}` : ""}
                      </p>
                    </div>
                    {current.accepts_bids && current.starting_bid !== null ? (
                      <TokenTag amount={current.starting_bid} />
                    ) : (
                      <Badge variant="sage">Swap only</Badge>
                    )}
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              aria-label="Undo last swipe"
              title="Undo last swipe"
            >
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleAction("pass")}
              aria-label="Pass"
            >
              <X className="h-5 w-5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleAction("save")}
              aria-label="Save"
            >
              <Bookmark className="h-5 w-5" />
            </Button>
            <Button
              variant="default"
              size="icon"
              onClick={() => handleAction("like")}
              aria-label="Like"
            >
              <Heart className="h-5 w-5" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleAction("inspect")}
            >
              {current.accepts_bids ? (
                <Coins className="mr-1.5 h-4 w-4" />
              ) : (
                <ArrowLeftRight className="mr-1.5 h-4 w-4" />
              )}
              View listing
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
