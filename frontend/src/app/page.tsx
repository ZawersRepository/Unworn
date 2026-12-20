"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Coins, Layers, ShieldCheck } from "lucide-react";

import { ImpactRibbon } from "@/components/ImpactRibbon";
import { ListingCard } from "@/components/ListingCard";
import { StitchedDivider } from "@/components/StitchedDivider";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePreviewStore } from "@/lib/mocks/store";

export default function HomePage() {
  const { listings, toggleLike, toggleSave } = usePreviewStore();
  const featured = listings.slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Asymmetric Editorial Hero */}
      <section className="grid items-center gap-10 py-2 lg:grid-cols-12 lg:py-6">
        <div className="space-y-6 lg:col-span-6">
          <Badge variant="sage">Token-based wardrobe exchange</Badge>
          <h1 className="font-heading text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-5xl">
            Give unworn garments a second life, without pricing games.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            List clean pieces from your closet, earn tokens at the Unworn Mall, place
            escrow-backed bids, or swap directly when wardrobes match.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link href="/browse">
                Browse the rack
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="secondary" size="lg" asChild>
              <Link href="/sell">List a garment</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/swipe">
                <Layers className="h-4 w-4" aria-hidden="true" />
                Swipe mode
              </Link>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted">
            <TokenTag amount={0} variant="compact" />
            <span>start at 0 tokens — earn tokens by handing in garments at the Unworn Mall</span>
          </div>
        </div>

        {/* 3-photo editorial collage */}
        <div className="grid grid-cols-12 gap-3 sm:gap-4 lg:col-span-6">
          <div className="col-span-7 overflow-hidden rounded-[10px] border border-line bg-surface">
            <img
              src="/demo/wool-trench.jpg"
              alt="Camel wool-blend belted trench coat on a wooden hanger"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <div className="col-span-5 flex flex-col gap-3 sm:gap-4">
            <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <img
                src="/demo/linen-overshirt.jpg"
                alt="Olive washed linen overshirt on cream cloth"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
            <div className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <img
                src="/demo/ivory-kurta.jpg"
                alt="Hand-embroidered ivory cotton kurta on wooden hanger"
                className="aspect-[4/5] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <StitchedDivider label="How tokens work" />

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-[10px] border border-line bg-surface p-6">
          <Coins className="h-5 w-5 text-token-gold" aria-hidden="true" />
          <h2 className="mt-4 font-heading text-xl font-medium text-ink">
            1. Hand in at the Unworn Mall
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            New members start with 0 tokens. Bring garments to the Unworn Mall desk to earn
            staff-confirmed tokens, or list pieces for direct swaps and bids.
          </p>
        </div>

        <div className="rounded-[10px] border border-line bg-surface p-6">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-heading text-xl font-medium text-ink">
            2. Bid or swap with escrow
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Tokens sit held during the 72-hour bid window and 48-hour return check, releasing to
            the seller only once both parties are settled.
          </p>
        </div>

        <div className="rounded-[10px] border border-line bg-surface p-6">
          <BookOpen className="h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="mt-4 font-heading text-xl font-medium text-ink">
            3. Track every garment&apos;s story
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Completed exchanges stamp the garment passport with owner lineage and estimate
            water and carbon savings.
          </p>
        </div>
      </section>

      <StitchedDivider label="Fresh on the rack" />

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl font-medium text-ink">Featured pieces</h2>
            <p className="text-sm text-muted">
              Curated from active community wardrobes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Preview data</Badge>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/browse">See all garments</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <ListingCard
              key={item.id}
              item={item}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
            />
          ))}
        </div>

        <ImpactRibbon
          co2KgLow={18.5}
          co2KgHigh={36.2}
          waterLitersLow={7100}
          waterLitersHigh={13500}
          source="Placeholder LCA range across tops, outerwear, and denim — verify with cited WRAP / Ellen MacArthur Foundation figures."
        />
      </section>
    </div>
  );
}
