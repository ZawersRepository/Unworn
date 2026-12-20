"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, PackagePlus, ShoppingBag, Sparkles, Store } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { TokenTag } from "@/components/TokenTag";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { usePreviewStore } from "@/lib/mocks/store";

interface MallItem {
  id: string;
  title: string;
  category: string;
  size: string;
  condition: "Like New" | "Good" | "Fair";
  tokens: number;
  location: string;
  image: string;
  qualityNote: string;
}

const INITIAL_MALL_STOCK: MallItem[] = [
  {
    id: "mall-1",
    title: "Oversized Corduroy overshirt",
    category: "Outerwear",
    size: "M",
    condition: "Like New",
    tokens: 45,
    location: "Unworn Mall — Rack A3",
    image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80",
    qualityNote: "Staff-verified intake. Zero defects detected.",
  },
  {
    id: "mall-2",
    title: "Vintage Straight-Leg Denim",
    category: "Bottoms",
    size: "32",
    condition: "Good",
    tokens: 35,
    location: "Unworn Mall — Rack B1",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80",
    qualityNote: "Minor hem wear; priced accordingly by Mall staff.",
  },
  {
    id: "mall-3",
    title: "Merino Crewneck Sweater",
    category: "Knitwear",
    size: "L",
    condition: "Like New",
    tokens: 50,
    location: "Unworn Mall — Rack C2",
    image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=600&q=80",
    qualityNote: "Staff-verified intake. Clean fabric, no pilling.",
  },
  {
    id: "mall-4",
    title: "Canvas Utility Tote",
    category: "Accessories",
    size: "One Size",
    condition: "Fair",
    tokens: 20,
    location: "Unworn Mall — Shelf D4",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&q=80",
    qualityNote: "Lightly faded print; sturdy stitching.",
  },
];

const DESK_SLOTS = [
  { id: "slot-1", day: "Tomorrow", time: "10:00 – 10:30", spots: 3 },
  { id: "slot-2", day: "Tomorrow", time: "14:00 – 14:30", spots: 2 },
  { id: "slot-3", day: "Thu, Dec 22", time: "11:30 – 12:00", spots: 4 },
  { id: "slot-4", day: "Fri, Dec 23", time: "15:00 – 15:30", spots: 1 },
];

export default function MallPage() {
  const { toast } = useToast();
  const { wallet, spendTokens } = usePreviewStore();

  const [mallItems, setMallItems] = React.useState<MallItem[]>(INITIAL_MALL_STOCK);
  const [purchasedIds, setPurchasedIds] = React.useState<string[]>([]);
  const [selectedItem, setSelectedItem] = React.useState<MallItem | null>(null);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All");

  // Hand-in registration state (M3 FE-1)
  const [handInTitle, setHandInTitle] = React.useState("");
  const [handInCategory, setHandInCategory] = React.useState("Tops");
  const [handInSize, setHandInSize] = React.useState("M");
  const [handInNotes, setHandInNotes] = React.useState("");
  const [handIns, setHandIns] = React.useState<
    Array<{ id: string; title: string; category: string; size: string; status: string; code: string }>
  >([
    {
      id: "hi-101",
      title: "olive-chino-trousers",
      category: "Bottoms",
      size: "30",
      status: "Registered — Bring to Mall Desk",
      code: "MALL-4821",
    },
  ]);

  // Desk time slots state (M3 FE-9)
  const [bookedSlotId, setBookedSlotId] = React.useState<string | null>(null);

  const categories = ["All", "Outerwear", "Bottoms", "Knitwear", "Accessories"];
  const visibleItems = mallItems.filter(
    (item) => categoryFilter === "All" || item.category === categoryFilter
  );

  function handleBuyMallItem(item: MallItem) {
    const res = spendTokens(item.tokens, `Mall purchase: ${item.title}`);
    if (!res.ok) {
      toast({
        title: "Insufficient tokens",
        description: res.message,
        variant: "destructive",
      });
      return;
    }
    setPurchasedIds((prev) => [...prev, item.id]);
    setSelectedItem(null);
    toast({
      title: "Mall purchase confirmed",
      description: `${item.title} is reserved for pickup at ${item.location}.`,
    });
  }

  function handleRegisterHandIn(e: React.FormEvent) {
    e.preventDefault();
    if (!handInTitle.trim()) return;
    const code = `MALL-${Math.floor(1000 + Math.random() * 9000)}`;
    setHandIns((prev) => [
      {
        id: `hi-${Date.now()}`,
        title: handInTitle.trim(),
        category: handInCategory,
        size: handInSize,
        status: "Registered — Bring to Mall Desk",
        code,
      },
      ...prev,
    ]);
    setHandInTitle("");
    setHandInNotes("");
    toast({
      title: "Hand-in registered",
      description: `Show code ${code} at the Unworn Mall desk for staff valuation.`,
    });
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Unworn Mall"
        description="Browse staff-verified Mall stock, register garments for token hand-in, and book a desk time slot."
        actions={
          <div className="flex items-center gap-2">
            <TokenTag amount={wallet.available} />
            <Button asChild variant="outline" size="sm">
              <Link href="/wallet">Wallet</Link>
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="stock" className="mt-6">
        <TabsList>
          <TabsTrigger value="stock" className="gap-1.5">
            <Store className="h-4 w-4" />
            Mall Stock
          </TabsTrigger>
          <TabsTrigger value="hand-in" className="gap-1.5">
            <PackagePlus className="h-4 w-4" />
            Register Hand-In
          </TabsTrigger>
          <TabsTrigger value="slots" className="gap-1.5">
            <Calendar className="h-4 w-4" />
            Desk Time Slots
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={categoryFilter === cat ? "default" : "outline"}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleItems.map((item) => {
              const isPurchased = purchasedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[12px] border border-line bg-surface"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-paper">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-ink">{item.title}</h3>
                      <TokenTag amount={item.tokens} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {item.category} · Size {item.size} · {item.condition}
                    </p>
                    <p className="mt-2 text-xs text-muted">{item.qualityNote}</p>
                    <div className="mt-auto pt-4">
                      {isPurchased ? (
                        <Button disabled className="w-full" variant="outline">
                          <CheckCircle2 className="mr-1.5 h-4 w-4 text-primary" />
                          Purchased for Pickup
                        </Button>
                      ) : (
                        <Button
                          className="w-full"
                          onClick={() => setSelectedItem(item)}
                        >
                          <ShoppingBag className="mr-1.5 h-4 w-4" />
                          Buy with Tokens
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="hand-in" className="mt-6 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleRegisterHandIn}
            className="space-y-4 rounded-[12px] border border-line bg-surface p-5"
          >
            <h2 className="font-heading text-lg font-semibold text-ink">
              Register a Garment for Hand-In
            </h2>
            <p className="text-sm text-muted">
              Register your item before visiting the Mall desk. Staff will inspect the garment and credit tokens to your wallet.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium text-ink">Garment Title</label>
              <Input
                placeholder="e.g., Navy Wool Blazer"
                value={handInTitle}
                onChange={(e) => setHandInTitle(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-ink">Category</label>
                <Input
                  value={handInCategory}
                  onChange={(e) => setHandInCategory(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-ink">Size</label>
                <Input
                  value={handInSize}
                  onChange={(e) => setHandInSize(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-ink">Condition Notes (Optional)</label>
              <Input
                placeholder="Any wear, missing buttons, or brand details"
                value={handInNotes}
                onChange={(e) => setHandInNotes(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full">
              Register Hand-In
            </Button>
          </form>

          <div className="space-y-3 rounded-[12px] border border-line bg-surface p-5">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Your Registered Hand-Ins
            </h2>
            {handIns.map((hi) => (
              <div
                key={hi.id}
                className="flex items-center justify-between rounded-[10px] border border-line bg-paper p-3"
              >
                <div>
                  <p className="font-medium text-ink">{hi.title}</p>
                  <p className="text-xs text-muted">
                    {hi.category} · Size {hi.size} · Code: <span className="font-mono font-semibold">{hi.code}</span>
                  </p>
                </div>
                <StatusBadge status="pending" label={hi.status} />
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="slots" className="mt-6">
          <div className="rounded-[12px] border border-line bg-surface p-5">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Book a Mall Desk Time Slot
            </h2>
            <p className="mt-1 text-sm text-muted">
              Reserve a 30-minute intake window to avoid queues at the Unworn Mall desk.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {DESK_SLOTS.map((slot) => {
                const isBooked = bookedSlotId === slot.id;
                return (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between rounded-[10px] border border-line bg-paper p-4"
                  >
                    <div>
                      <p className="font-medium text-ink">{slot.day}</p>
                      <p className="text-sm text-muted">{slot.time}</p>
                      <p className="text-xs text-muted">{slot.spots} spots remaining</p>
                    </div>
                    <Button
                      variant={isBooked ? "outline" : "default"}
                      size="sm"
                      onClick={() => {
                        setBookedSlotId(slot.id);
                        toast({
                          title: "Desk slot booked",
                          description: `Reserved ${slot.day} at ${slot.time}.`,
                        });
                      }}
                    >
                      {isBooked ? "Booked" : "Reserve"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Mall Purchase</DialogTitle>
            <DialogDescription>
              Tokens spent at the Unworn Mall are permanently removed from circulation (token sink).
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-2 rounded-[10px] border border-line bg-paper p-4 text-sm">
              <p className="font-medium text-ink">{selectedItem.title}</p>
              <p className="text-muted">
                Price: <span className="font-semibold text-ink">{selectedItem.tokens} tokens</span>
              </p>
              <p className="text-muted">Pickup: {selectedItem.location}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedItem(null)}>
              Cancel
            </Button>
            {selectedItem && (
              <Button onClick={() => handleBuyMallItem(selectedItem)}>
                Confirm Purchase
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
