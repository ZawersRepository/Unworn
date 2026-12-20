"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { SlidersHorizontal, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { GarmentPassport } from "@/components/GarmentPassport";
import { ImpactRibbon } from "@/components/ImpactRibbon";
import { ListingCard, type ListingCardItem } from "@/components/ListingCard";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge, type UnwornStatus } from "@/components/StatusBadge";
import { StepTimeline } from "@/components/StepTimeline";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import {
  DESIGN_EXCHANGE_STEPS,
  DESIGN_PASSPORT_OWNERS,
  DESIGN_SHOWCASE_LISTINGS,
} from "@/lib/mocks/design-showcase";

const COLOR_TOKENS = [
  { name: "paper", hex: "#FAF6EF", use: "Page background", swatchClass: "bg-paper border-line" },
  { name: "surface", hex: "#FFFFFF", use: "Cards & sheets", swatchClass: "bg-surface border-line" },
  { name: "ink", hex: "#1C1A17", use: "Primary text", swatchClass: "bg-ink border-ink" },
  { name: "muted", hex: "#6B655C", use: "Secondary text", swatchClass: "bg-muted border-muted" },
  { name: "line", hex: "#E7DFD2", use: "1px borders, dividers", swatchClass: "bg-line border-line" },
  { name: "primary (forest)", hex: "#1F4D3A", use: "Buttons, links, active", swatchClass: "bg-primary border-primary" },
  { name: "accent (terracotta)", hex: "#C4572F", use: "Mutual match, emphasis", swatchClass: "bg-accent border-accent" },
  { name: "sage", hex: "#DCE6D5", use: "Soft & impact badges", swatchClass: "bg-sage border-primary/20" },
  { name: "token gold", hex: "#B8892B", use: "Token hang-tags only", swatchClass: "bg-token-gold border-token-gold" },
  { name: "success", hex: "#2E7D4F", use: "Completed / verified", swatchClass: "bg-success border-success" },
  { name: "warning", hex: "#B7791F", use: "Pending / held", swatchClass: "bg-warning border-warning" },
  { name: "danger", hex: "#B3382C", use: "Error / dispute", swatchClass: "bg-danger border-danger" },
];

const ALL_STATUSES: UnwornStatus[] = [
  "published",
  "draft",
  "reserved",
  "exchanged",
  "active",
  "won",
  "lost",
  "expired",
  "requested",
  "item_selected",
  "awaiting_handover",
  "one_confirmed",
  "completed",
  "return_requested",
  "disputed",
  "verified",
  "unverified",
];

export default function DesignSystemPage() {
  const { toast } = useToast();
  const [listings, setListings] = React.useState<ListingCardItem[]>(DESIGN_SHOWCASE_LISTINGS);
  const [selectedCondition, setSelectedCondition] = React.useState("like_new");

  function toggleLike(id: string) {
    setListings((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              liked: !item.liked,
              likeCount: item.liked ? item.likeCount - 1 : item.likeCount + 1,
            }
          : item
      )
    );
  }

  function toggleSave(id: string) {
    setListings((prev) =>
      prev.map((item) => (item.id === id ? { ...item, saved: !item.saved } : item))
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="space-y-12"
    >
      <PageHeader
        eyebrow="Unworn Design System • /design"
        title="Warm Editorial Thrift"
        description="Living style guide and component inventory for the Unworn marketplace. Designed to feel like a calm independent boutique — 1px parchment dividers, 10px card corners, tabular token numerals, and photography-led layouts."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="outline">Preview data</Badge>
            <Button
              variant="secondary"
              onClick={() =>
                toast({
                  title: "Tokens held in escrow",
                  description: "28 tokens reserved for Olive Washed Linen Overshirt.",
                  variant: "success",
                })
              }
            >
              Trigger toast
            </Button>
          </div>
        }
      />

      {/* 1. Colour Tokens */}
      <section aria-labelledby="section-colours" className="space-y-5">
        <div className="space-y-1">
          <h2 id="section-colours" className="font-heading text-2xl font-medium text-ink">
            01. Colour Tokens
          </h2>
          <p className="text-sm text-muted">
            Defined in <code>src/styles/tokens.css</code> and mapped directly into Tailwind v4.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {COLOR_TOKENS.map((token) => (
            <div
              key={token.name}
              className="overflow-hidden rounded-[10px] border border-line bg-surface"
            >
              <div className={`h-16 w-full border-b ${token.swatchClass}`} />
              <div className="space-y-0.5 p-3">
                <p className="text-sm font-medium text-ink">{token.name}</p>
                <p className="font-mono text-xs text-muted">{token.hex}</p>
                <p className="text-xs text-muted">{token.use}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <StitchedDivider label="Typography & numerals" />

      {/* 2. Typography */}
      <section aria-labelledby="section-typography" className="space-y-5">
        <h2 id="section-typography" className="font-heading text-2xl font-medium text-ink">
          02. Typography &amp; Tabular Numerals
        </h2>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <Badge variant="outline">Headings • Fraunces</Badge>
            <div className="space-y-2">
              <p className="font-heading text-4xl font-medium text-ink">Display Heading 36px</p>
              <p className="font-heading text-2xl font-medium text-ink">Section Heading 24px</p>
              <p className="font-heading text-lg font-medium text-ink">Card &amp; Passport 18px</p>
            </div>
          </div>

          <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <Badge variant="outline">UI &amp; Body • Instrument Sans</Badge>
            <p className="text-base leading-relaxed text-ink">
              Regular 16px body copy stays calm, legible, and left-aligned across editorial
              sections and garment descriptions.
            </p>
            <p className="text-sm text-muted">
              Muted 14px secondary metadata for condition notes, city circles, and timestamps.
            </p>
            <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3">
              <div>
                <span className="block text-xs text-muted">Tabular token figures</span>
                <span className="text-lg font-semibold text-token-gold tabular-nums">
                  111 / 50 / 888
                </span>
              </div>
              <TokenTag amount={50} />
              <TokenTag amount={50} variant="locked" />
              <TokenTag amount={28} variant="held" />
            </div>
          </div>
        </div>
      </section>

      <StitchedDivider label="Shadcn primitives" />

      {/* 3. Restyled Shadcn Primitives */}
      <section aria-labelledby="section-primitives" className="space-y-6">
        <div className="space-y-1">
          <h2 id="section-primitives" className="font-heading text-2xl font-medium text-ink">
            03. Restyled Primitives
          </h2>
          <p className="text-sm text-muted">
            10px radius, 1px line borders, no heavy shadows, visible forest focus rings.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Buttons & Badges */}
          <div className="space-y-5 rounded-[10px] border border-line bg-surface p-6">
            <h3 className="font-heading text-lg font-medium text-ink">Buttons &amp; Badges</h3>
            <div className="flex flex-wrap gap-2.5">
              <Button>Primary forest</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="accent">Terracotta</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <Badge>Default</Badge>
              <Badge variant="primary">Primary</Badge>
              <Badge variant="sage">Sage</Badge>
              <Badge variant="terracotta">Terracotta</Badge>
              <Badge variant="gold">Gold</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="danger">Danger</Badge>
            </div>
          </div>

          {/* Inputs & Select */}
          <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h3 className="font-heading text-lg font-medium text-ink">Inputs &amp; Select</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="design-input-ok" className="text-xs font-medium text-ink">
                  Garment title
                </label>
                <Input id="design-input-ok" defaultValue="Olive Washed Linen Overshirt" />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="design-select-cond" className="text-xs font-medium text-ink">
                  Declared condition
                </label>
                <Select value={selectedCondition} onValueChange={setSelectedCondition}>
                  <SelectTrigger id="design-select-cond">
                    <SelectValue placeholder="Choose condition" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New with tags</SelectItem>
                    <SelectItem value="like_new">Like new</SelectItem>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="design-input-err" className="text-xs font-medium text-ink">
                  Validation error state
                </label>
                <Input
                  id="design-input-err"
                  aria-invalid="true"
                  defaultValue="250"
                />
                <p className="text-xs text-danger">Starting bid exceeds admin cap (200).</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="design-input-disabled" className="text-xs font-medium text-muted">
                  Disabled input
                </label>
                <Input id="design-input-disabled" disabled value="Email verified" />
              </div>
            </div>
          </div>

          {/* Tabs, Dialog & Sheet */}
          <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h3 className="font-heading text-lg font-medium text-ink">
              Tabs, Dialog &amp; Drawer Sheet
            </h3>
            <Tabs defaultValue="bids">
              <TabsList>
                <TabsTrigger value="bids">Public bids (3)</TabsTrigger>
                <TabsTrigger value="swaps">Swap offers (1)</TabsTrigger>
                <TabsTrigger value="history">Ledger</TabsTrigger>
              </TabsList>
              <TabsContent value="bids" className="rounded-[10px] border border-line bg-paper p-3 text-sm text-muted">
                Tabs separate bids and swap offers cleanly inside the listing offers panel.
              </TabsContent>
              <TabsContent value="swaps" className="rounded-[10px] border border-line bg-paper p-3 text-sm text-muted">
                Buyers propose one active listing; sellers select and confirm without tokens.
              </TabsContent>
              <TabsContent value="history" className="rounded-[10px] border border-line bg-paper p-3 text-sm text-muted">
                Every token hold, release, and transfer writes an append-only ledger entry.
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap gap-3 pt-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary">Open accept dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Accept Amara&apos;s bid of 28 tokens?</DialogTitle>
                    <DialogDescription>
                      Accepting locks this listing and creates an exchange. All other active bids
                      and swap offers will be cancelled and held tokens released immediately.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="secondary">Keep reviewing</Button>
                    <Button>Confirm &amp; reserve item</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    Open mobile filter sheet
                  </Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle>Filter rack</SheetTitle>
                    <SheetDescription>
                      Mobile drawer variant used on /browse at 390px viewports.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="mt-6 space-y-3 text-sm text-muted">
                    <p>Category: Tops, Outerwear, Bottoms, Dresses &amp; Traditional</p>
                    <p>Condition: New with tags, Like new, Good, Fair</p>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          {/* Loading Skeleton */}
          <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h3 className="font-heading text-lg font-medium text-ink">Loading Skeleton State</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2.5 rounded-[10px] border border-line p-3">
                <Skeleton className="aspect-[4/5] w-full" />
                <Skeleton className="h-4 w-4/5" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
              <div className="space-y-2.5 rounded-[10px] border border-line p-3">
                <Skeleton className="aspect-[4/5] w-full" />
                <Skeleton className="h-4 w-3/4" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <StitchedDivider label="Signature components" />

      {/* 4. Signature Components */}
      <section aria-labelledby="section-signature" className="space-y-8">
        <div className="space-y-1">
          <h2 id="section-signature" className="font-heading text-2xl font-medium text-ink">
            04. Signature Components
          </h2>
          <p className="text-sm text-muted">
            Custom editorial components built for Unworn&apos;s token economy, lineage, and exchanges.
          </p>
        </div>

        {/* Status Badges */}
        <div className="space-y-3 rounded-[10px] border border-line bg-surface p-6">
          <h3 className="font-heading text-lg font-medium text-ink">StatusBadge States</h3>
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </div>

        {/* Listing Cards */}
        <div id="listing-cards" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-xl font-medium text-ink">
              ListingCard (4:5 photo-first cards)
            </h3>
            <Badge variant="outline">Interactive mock state</Badge>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                item={item}
                href="#listing-cards"
                onToggleLike={toggleLike}
                onToggleSave={toggleSave}
              />
            ))}
          </div>
        </div>

        {/* StepTimeline */}
        <div className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-medium text-ink">
              StepTimeline (Exchange progress)
            </h3>
            <StatusBadge status="one_confirmed" />
          </div>
          <StepTimeline steps={DESIGN_EXCHANGE_STEPS} />
        </div>

        {/* GarmentPassport + ImpactRibbon */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GarmentPassport
              owners={DESIGN_PASSPORT_OWNERS}
              reuseCount={2}
              garmentCode="UW-LIN-042"
            />
          </div>
          <div className="space-y-4 lg:col-span-5">
            <ImpactRibbon
              co2KgLow={4.5}
              co2KgHigh={9.2}
              waterLitersLow={1800}
              waterLitersHigh={3100}
              source="Placeholder LCA range — replace with cited WRAP / Ellen MacArthur Foundation data before defense."
            />
            <div className="rounded-[10px] border border-line bg-surface p-5 text-sm text-muted">
              <div className="flex items-center gap-2 font-medium text-ink">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>AI-checked honesty rule</span>
              </div>
              <p className="mt-1.5 leading-relaxed">
                Stubbed services (Mall Quality Model, Turnstile, email provider) always
                surface a clear <code>Demo model</code> or <code>Preview data</code> label in the
                UI rather than pretending to be production ML.
              </p>
            </div>
          </div>
        </div>

        {/* EmptyState */}
        <EmptyState
          title="No garments match those filters yet"
          description="Try widening your size selection or clearing the condition filter to browse the rest of the community rack."
          action={<Button variant="secondary">Clear all filters</Button>}
        />
      </section>
    </motion.div>
  );
}
