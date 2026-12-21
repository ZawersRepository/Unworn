"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Trash2,
} from "lucide-react";

import type { GarmentCondition } from "@/components/ListingCard";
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
import { useToast } from "@/components/ui/use-toast";
import {
  STARTING_BID_TABLE,
  type CategorySlug,
} from "@/lib/mocks/marketplace";
import { uploadListingPhoto, useCreateListing } from "@/lib/api/listings";
import { usePreviewStore } from "@/lib/mocks/store";

interface UploadedPhoto {
  id: string;
  name: string;
  url: string;
}

export default function SellPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { economySettings } = usePreviewStore();
  const createListing = useCreateListing();

  const [photos, setPhotos] = React.useState<UploadedPhoto[]>([]);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState<CategorySlug>("tops");
  const [size, setSize] = React.useState("M");
  const [condition, setCondition] = React.useState<GarmentCondition>("like_new");
  const [colour, setColour] = React.useState("");
  const [approximateArea, setApproximateArea] = React.useState("");
  const [acceptsBids, setAcceptsBids] = React.useState(true);
  const [acceptsSwap, setAcceptsSwap] = React.useState(true);
  const [startingBid, setStartingBid] = React.useState("24");
  const [genuineConfirmed, setGenuineConfirmed] = React.useState(false);

  const bidRange = STARTING_BID_TABLE[category][condition];

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const validFiles = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, Math.max(0, 6 - photos.length));

    for (const file of validFiles) {
      try {
        const url = await uploadListingPhoto(file);
        setPhotos((prev) =>
          [...prev, { id: `${file.name}-${Date.now()}-${Math.random()}`, name: file.name, url }].slice(0, 6)
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not upload image.";
        toast({
          title: "Photo upload failed",
          description: message,
          variant: "destructive",
        });
      }
    }
  }

  function addSamplePhotos() {
    setPhotos([
      { id: "sample-1", name: "linen-overshirt.jpg", url: "/demo/linen-overshirt.jpg" },
      { id: "sample-2", name: "oatmeal-cardigan.jpg", url: "/demo/oatmeal-cardigan.jpg" },
    ]);
  }

  function movePhoto(index: number, delta: -1 | 1) {
    setPhotos((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function removePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  async function submitListing(status: "draft" | "active") {
    if (!title.trim()) {
      toast({
        title: "Title required",
        description: "Add a short title before saving.",
        variant: "destructive",
      });
      return;
    }
    if (status === "active" && photos.length < 2) {
      toast({
        title: "Add at least 2 photos",
        description: "Clear front and back photos are required before publishing.",
        variant: "destructive",
      });
      return;
    }
    if (status === "active" && !genuineConfirmed) {
      toast({
        title: "Confirmation required",
        description: "Confirm the item is genuine before publishing.",
        variant: "destructive",
      });
      return;
    }
    const numericStart = acceptsBids ? Number(startingBid) || bidRange.low : null;
    if (numericStart !== null && numericStart > economySettings.max_starting_bid) {
      toast({
        title: "Starting bid too high",
        description: `Admin cap is ${economySettings.max_starting_bid} tokens.`,
        variant: "destructive",
      });
      return;
    }

    const mappedCondition =
      condition === "new"
        ? "New"
        : condition === "like_new"
          ? "Like New"
          : condition === "good"
            ? "Good"
            : "Fair";
    const mappedCategory =
      category === "dresses_traditional" ? "dresses" : category;

    try {
      const created = await createListing.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        category: mappedCategory as "tops" | "bottoms" | "outerwear" | "dresses",
        size: size.trim(),
        condition: mappedCondition,
        colour: colour.trim() || null,
        accepts_swaps: acceptsSwap,
        accepts_bids: acceptsBids,
        starting_bid: numericStart,
        genuine_confirmed: genuineConfirmed,
        approximate_area: approximateArea.trim() || null,
        status,
        photos: photos.map((p, idx) => ({
          url: p.url,
          role: idx === 0 ? "front" : idx === 1 ? "back" : "extra",
        })),
      });
      toast({
        title: status === "draft" ? "Draft saved" : "Garment published",
        description:
          status === "draft"
            ? "Saved to your wardrobe. You can edit and publish it later."
            : "Listed on the rack. Check your item page.",
        variant: "success",
      });
      router.push(status === "draft" ? `/listings/${created.id}/edit` : `/listings/${created.id}`);
    } catch (err) {
      toast({
        title: status === "draft" ? "Could not save draft" : "Could not publish listing",
        description: err instanceof Error ? err.message : "Please check your fields and try again.",
        variant: "destructive",
      });
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    await submitListing("active");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Create listing"
        title="List a garment"
        description="Upload at least two clear photos and choose whether to accept token bids, direct swaps, or both."
        action={<Badge variant="outline">Preview + Demo model stub</Badge>}
      />

      <form onSubmit={handlePublish} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Photo Dropzone */}
          <section className="space-y-3 rounded-[10px] border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-medium text-ink">
                1. Photographs (minimum 2)
              </h2>
              <Button type="button" variant="outline" size="sm" onClick={addSamplePhotos}>
                Use sample photos
              </Button>
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFiles(e.dataTransfer.files);
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-line bg-paper px-4 py-8 text-center transition-colors hover:border-primary/50"
            >
              <ImagePlus className="mb-2 h-6 w-6 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium text-ink">
                Drop garment photos here or click to browse
              </span>
              <span className="mt-1 text-xs text-muted">
                Natural daylight, flat lay or hanger. Up to 6 images.
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>

            {photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-3 pt-2">
                {photos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-[8px] border border-line bg-paper"
                  >
                    <img
                      src={photo.url}
                      alt={`Uploaded garment preview ${index + 1}`}
                      className="aspect-[4/5] w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-1 border-t border-line bg-surface px-1.5 py-1">
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          onClick={() => movePhoto(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move photo ${index + 1} earlier`}
                          className="rounded p-1 text-muted hover:bg-paper disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhoto(index, 1)}
                          disabled={index === photos.length - 1}
                          aria-label={`Move photo ${index + 1} later`}
                          className="rounded p-1 text-muted hover:bg-paper disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        aria-label={`Remove photo ${index + 1}`}
                        className="rounded p-1 text-danger hover:bg-paper cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* Details Form */}
          <section className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h2 className="font-heading text-lg font-medium text-ink">2. Garment details</h2>

            <div className="space-y-1.5">
              <label htmlFor="sell-title" className="block text-xs font-medium text-ink">
                Title
              </label>
              <Input
                id="sell-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Olive Washed Linen Overshirt"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sell-desc" className="block text-xs font-medium text-ink">
                Description &amp; measurements
              </label>
              <textarea
                id="sell-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric weight, pit-to-pit measurements, and any minor wear."
                required
                className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="sell-category" className="block text-xs font-medium text-ink">
                  Category
                </label>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    setCategory(v as CategorySlug);
                  }}
                >
                  <SelectTrigger id="sell-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tops">Tops</SelectItem>
                    <SelectItem value="bottoms">Bottoms</SelectItem>
                    <SelectItem value="outerwear">Outerwear</SelectItem>
                    <SelectItem value="dresses_traditional">Dresses &amp; traditional</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sell-size" className="block text-xs font-medium text-ink">
                  Size
                </label>
                <Input
                  id="sell-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder="M"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sell-condition" className="block text-xs font-medium text-ink">
                  Declared condition
                </label>
                <Select
                  value={condition}
                  onValueChange={(v) => {
                    setCondition(v as GarmentCondition);
                  }}
                >
                  <SelectTrigger id="sell-condition">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New with tags</SelectItem>
                    <SelectItem value="like_new">Like new</SelectItem>
                    <SelectItem value="good">Good</SelectItem>
                    <SelectItem value="fair">Fair</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="sell-colour" className="block text-xs font-medium text-ink">
                  Colour (optional)
                </label>
                <Input
                  id="sell-colour"
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  placeholder="Olive green"
                  maxLength={40}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sell-area" className="block text-xs font-medium text-ink">
                  Approximate area (never exact address)
                </label>
                <Input
                  id="sell-area"
                  value={approximateArea}
                  onChange={(e) => setApproximateArea(e.target.value)}
                  placeholder="F-7, Islamabad"
                  maxLength={120}
                />
              </div>
            </div>

            <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={acceptsBids}
                  onChange={(e) => setAcceptsBids(e.target.checked)}
                  className="h-4 w-4 accent-[#1F4D3A]"
                />
                <span>Accept token bids</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={acceptsSwap}
                  onChange={(e) => setAcceptsSwap(e.target.checked)}
                  className="h-4 w-4 accent-[#1F4D3A]"
                />
                <span>Accept direct swaps</span>
              </label>
            </div>

            {acceptsBids ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sell-start-bid" className="font-medium text-ink">
                    Starting bid (tokens)
                  </label>
                  <span className="text-muted tabular-nums">
                    Suggested: {bidRange.low}–{bidRange.high} tok (cap {economySettings.max_starting_bid})
                  </span>
                </div>
                <Input
                  id="sell-start-bid"
                  type="number"
                  min={1}
                  max={economySettings.max_starting_bid}
                  value={startingBid}
                  onChange={(e) => setStartingBid(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            ) : null}
          </section>
        </div>

        {/* Right: Condition Check Card (Stub) */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="sticky top-24 space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-medium text-ink">
                3. Publish summary
              </h2>
            </div>

            <div className="rounded-[10px] border border-line bg-paper p-3 text-xs">
              <p className="font-medium text-ink">
                Suggested starting bid: {bidRange.low}–{bidRange.high} tok
              </p>
              <p className="mt-1 text-muted">
                Listings publish directly without automated photo checks. Buyers inspect garments
                at handover.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-xs text-ink">
              <input
                type="checkbox"
                checked={genuineConfirmed}
                onChange={(e) => setGenuineConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1F4D3A]"
              />
              <span>
                I confirm this garment is genuine and described accurately. Required to publish.
              </span>
            </label>

            <div className="space-y-2">
              <Button
                type="submit"
                className="w-full"
                disabled={
                  createListing.isPending ||
                  photos.length < 2 ||
                  !title.trim() ||
                  !description.trim() ||
                  !genuineConfirmed
                }
              >
                {createListing.isPending ? "Saving..." : "Publish garment"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={createListing.isPending || !title.trim()}
                onClick={() => submitListing("draft")}
              >
                Save as draft
              </Button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
