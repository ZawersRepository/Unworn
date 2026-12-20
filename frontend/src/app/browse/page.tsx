"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ListingCard } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useListings, type ListingSummary } from "@/lib/api/listings";

const CATEGORIES = [
  { value: "all", label: "All categories" },
  { value: "tops", label: "Tops & knitwear" },
  { value: "bottoms", label: "Bottoms & denim" },
  { value: "outerwear", label: "Outerwear" },
  { value: "dresses", label: "Dresses & traditional" },
];

const CONDITIONS = [
  { value: "all", label: "Any condition" },
  { value: "New", label: "New with tags" },
  { value: "Like New", label: "Like new" },
  { value: "Good", label: "Good" },
  { value: "Fair", label: "Fair" },
];

const SIZES = ["all", "XS", "S", "M", "L", "XL", "30", "32"];

function toCardCondition(cond: ListingSummary["condition"]) {
  switch (cond) {
    case "New":
      return "new" as const;
    case "Like New":
      return "like_new" as const;
    case "Good":
      return "good" as const;
    default:
      return "fair" as const;
  }
}

function BrowseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "all";
  const condition = searchParams.get("condition") ?? "all";
  const size = searchParams.get("size") ?? "all";
  const accepts = searchParams.get("accepts") ?? "all";
  const sort = searchParams.get("sort") ?? "featured";

  const [searchDraft, setSearchDraft] = React.useState(q);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setSearchDraft(q);
  }, [q]);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all" || value === "featured") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.replace(qs ? `/browse?${qs}` : "/browse", { scroll: false });
  }

  function clearFilters() {
    setSearchDraft("");
    router.replace("/browse", { scroll: false });
  }

  const offerType =
    accepts === "bids" ? "bid" : accepts === "swap" ? "swap" : undefined;

  const { data: listingsData, isLoading, isError, error } = useListings({
    q: q.trim() || undefined,
    category: category !== "all" ? category : undefined,
    size: size !== "all" ? size : undefined,
    condition: condition !== "all" ? condition : undefined,
    offer_type: offerType,
    page: 1,
    page_size: 20,
  });

  const filtered = React.useMemo(() => {
    const items = listingsData?.items ?? [];
    return items.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      size: item.size,
      condition: toCardCondition(item.condition),
      city: item.approximate_area ?? "Islamabad",
      photoUrl:
        item.main_photo_url ??
        "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600&auto=format&fit=crop&q=60",
      acceptsSwap: item.accepts_swaps,
      acceptsBids: item.accepts_bids,
      highestBidOrStart: item.starting_bid ?? undefined,
      sellerName: item.seller_display_name,
      likeCount: 0,
      liked: false,
      saved: false,
      href: `/listings/${item.id}`,
    }));
  }, [listingsData]);

  const activeFilterCount = [
    q.trim() ? 1 : 0,
    category !== "all" ? 1 : 0,
    condition !== "all" ? 1 : 0,
    size !== "all" ? 1 : 0,
    accepts !== "all" ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const filterForm = (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="browse-category" className="block text-xs font-medium text-ink">
          Category
        </label>
        <Select value={category} onValueChange={(v) => setParam("category", v)}>
          <SelectTrigger id="browse-category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="browse-size" className="block text-xs font-medium text-ink">
          Size
        </label>
        <Select value={size} onValueChange={(v) => setParam("size", v)}>
          <SelectTrigger id="browse-size">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SIZES.map((s) => (
              <SelectItem key={s} value={s}>
                {s === "all" ? "All sizes" : `Size ${s}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="browse-condition" className="block text-xs font-medium text-ink">
          Condition
        </label>
        <Select value={condition} onValueChange={(v) => setParam("condition", v)}>
          <SelectTrigger id="browse-condition">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONDITIONS.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="browse-accepts" className="block text-xs font-medium text-ink">
          Exchange mode
        </label>
        <Select value={accepts} onValueChange={(v) => setParam("accepts", v)}>
          <SelectTrigger id="browse-accepts">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tokens or swap</SelectItem>
            <SelectItem value="bids">Accepts token bids</SelectItem>
            <SelectItem value="swap">Open to direct swap</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {activeFilterCount > 0 ? (
        <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear filters ({activeFilterCount})
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Community rack"
        title="Browse garments"
        description="Pieces open for token bids and direct wardrobe swaps. Mutual matches highlight when a seller's wants align with yours."
        action={<Badge variant="outline">Preview data</Badge>}
      />

      {/* Search + Sort + Mobile Drawer */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParam("q", searchDraft.trim());
          }}
          className="flex flex-1 gap-2 sm:max-w-md"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search fabrics, titles, cities..."
              aria-label="Filter garments by keyword"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="flex items-center gap-2.5">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="secondary" className="lg:hidden">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Filter rack</SheetTitle>
                <SheetDescription>Filters sync with the URL cleanly.</SheetDescription>
              </SheetHeader>
              <div className="mt-6">{filterForm}</div>
            </SheetContent>
          </Sheet>

          <div className="w-48">
            <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
              <SelectTrigger aria-label="Sort listings">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Recommended &amp; matches</SelectItem>
                <SelectItem value="likes">Most liked</SelectItem>
                <SelectItem value="tokens_low">Lowest tokens first</SelectItem>
                <SelectItem value="tokens_high">Highest tokens first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside
          aria-label="Desktop filters"
          className="hidden h-fit rounded-[10px] border border-line bg-surface p-5 lg:col-span-3 lg:block"
        >
          <h2 className="mb-4 font-heading text-lg font-medium text-ink">Refine rack</h2>
          {filterForm}
        </aside>

        <div className="lg:col-span-9">
          {isLoading ? (
            <div className="py-12 text-sm text-muted">Loading rack...</div>
          ) : isError ? (
            <EmptyState
              title="Could not load listings"
              description={error instanceof Error ? error.message : "Please log in to browse the marketplace."}
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No garments match those filters"
              description="Try widening the size or condition filters to explore more items from the community."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => (
                <ListingCard
                  key={item.id}
                  item={item}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BrowsePage() {
  return (
    <React.Suspense fallback={<div className="py-12 text-sm text-muted">Loading rack...</div>}>
      <BrowseContent />
    </React.Suspense>
  );
}
