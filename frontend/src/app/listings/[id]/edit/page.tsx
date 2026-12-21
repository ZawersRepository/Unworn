"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { useMe } from "@/lib/api/hooks";
import {
  uploadListingPhoto,
  useListing,
  useUpdateListing,
} from "@/lib/api/listings";

interface PhotoItem {
  id: string;
  url: string;
  role: "front" | "back" | "extra";
}

type CategoryValue = "tops" | "bottoms" | "outerwear" | "dresses";
type ConditionValue = "New" | "Like New" | "Good" | "Fair";

export default function EditListingPage() {
  const params = useParams<{ id: string }>();
  const listingId = params?.id ?? "";
  const router = useRouter();
  const { toast } = useToast();
  const { data: me, isLoading: meLoading } = useMe();
  const { data: listing, isLoading, isError, error } = useListing(listingId || null);
  const updateListing = useUpdateListing(listingId);

  const [initialized, setInitialized] = React.useState(false);
  const [photos, setPhotos] = React.useState<PhotoItem[]>([]);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [category, setCategory] = React.useState<CategoryValue>("tops");
  const [size, setSize] = React.useState("M");
  const [condition, setCondition] = React.useState<ConditionValue>("Like New");
  const [colour, setColour] = React.useState("");
  const [approximateArea, setApproximateArea] = React.useState("");
  const [acceptsBids, setAcceptsBids] = React.useState(true);
  const [acceptsSwap, setAcceptsSwap] = React.useState(true);
  const [startingBid, setStartingBid] = React.useState("20");
  const [genuineConfirmed, setGenuineConfirmed] = React.useState(false);

  React.useEffect(() => {
    if (listing && !initialized) {
      setTitle(listing.title);
      setDescription(listing.description ?? "");
      setCategory(listing.category as CategoryValue);
      setSize(listing.size);
      setCondition(listing.condition as ConditionValue);
      setColour(listing.colour ?? "");
      setApproximateArea(listing.approximate_area ?? "");
      setAcceptsBids(listing.accepts_bids);
      setAcceptsSwap(listing.accepts_swaps);
      setStartingBid(listing.starting_bid ? String(listing.starting_bid) : "20");
      setGenuineConfirmed(listing.genuine_confirmed);
      setPhotos(
        [...(listing.photos ?? [])]
          .sort((a, b) => a.position - b.position)
          .map((p) => ({
            id: p.id,
            url: p.url,
            role: (p.role === "front" || p.role === "back" ? p.role : "extra") as
              | "front"
              | "back"
              | "extra",
          }))
      );
      setInitialized(true);
    }
  }, [listing, initialized]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const validFiles = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, Math.max(0, 6 - photos.length));

    for (const file of validFiles) {
      try {
        const url = await uploadListingPhoto(file);
        setPhotos((prev) =>
          [
            ...prev,
            { id: `${file.name}-${Date.now()}-${Math.random()}`, url, role: "extra" as const },
          ].slice(0, 6)
        );
      } catch (err) {
        toast({
          title: "Photo upload failed",
          description: err instanceof Error ? err.message : "Could not upload image.",
          variant: "destructive",
        });
      }
    }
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

  async function saveListing(targetStatus: "draft" | "active") {
    if (!title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title.",
        variant: "destructive",
      });
      return;
    }
    if (targetStatus === "active" && photos.length < 2) {
      toast({
        title: "Add at least 2 photos",
        description: "Front and back photos are required to publish.",
        variant: "destructive",
      });
      return;
    }
    if (targetStatus === "active" && !genuineConfirmed) {
      toast({
        title: "Confirmation required",
        description: "Confirm the item is genuine before publishing.",
        variant: "destructive",
      });
      return;
    }

    const numericBid = acceptsBids ? Math.max(1, Number(startingBid) || 1) : null;

    try {
      const updated = await updateListing.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        category,
        size: size.trim(),
        condition,
        colour: colour.trim() || null,
        approximate_area: approximateArea.trim() || null,
        accepts_swaps: acceptsSwap,
        accepts_bids: acceptsBids,
        starting_bid: numericBid,
        genuine_confirmed: genuineConfirmed,
        status: targetStatus,
        photos: photos.map((p, idx) => ({
          url: p.url,
          role: idx === 0 ? "front" : idx === 1 ? "back" : "extra",
        })),
      });
      toast({
        title:
          targetStatus === "active" && listing?.status === "draft"
            ? "Listing published"
            : "Changes saved",
        variant: "success",
      });
      router.push(`/listings/${updated.id}`);
    } catch (err) {
      toast({
        title: "Could not save listing",
        description: err instanceof Error ? err.message : "Please check your fields.",
        variant: "destructive",
      });
    }
  }

  if (isLoading || meLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!me) {
    return (
      <EmptyState
        title="Sign in to edit listings"
        description="You need to be signed in as the seller to edit this garment."
        action={
          <Button asChild>
            <Link href={`/login?next=/listings/${listingId}/edit`}>Sign in</Link>
          </Button>
        }
      />
    );
  }

  if (isError || !listing) {
    return (
      <EmptyState
        title="Listing not found"
        description={error instanceof Error ? error.message : "This listing could not be loaded."}
        action={
          <Button asChild variant="secondary">
            <Link href="/me/listings">Back to my listings</Link>
          </Button>
        }
      />
    );
  }

  if (listing.seller_id !== me.id) {
    return (
      <EmptyState
        title="Not authorized"
        description="You can only edit your own listings."
        action={
          <Button asChild variant="secondary">
            <Link href={`/listings/${listing.id}`}>View listing</Link>
          </Button>
        }
      />
    );
  }

  if (listing.status === "in_exchange" || listing.status === "exchanged") {
    return (
      <EmptyState
        title="Listing locked"
        description="This listing cannot be edited after an offer has been accepted."
        action={
          <Button asChild variant="secondary">
            <Link href={`/listings/${listing.id}`}>View listing</Link>
          </Button>
        }
      />
    );
  }

  const isDraft = listing.status === "draft";

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/me/listings"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to my listings
        </Link>
        <StatusBadge status={isDraft ? "draft" : "published"} />
      </div>

      <PageHeader
        eyebrow={isDraft ? "Edit draft" : "Edit listing"}
        title={listing.title}
        description="Update photos, details, approximate area, or offer types."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveListing(isDraft ? "active" : "active");
        }}
        className="grid gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-3 rounded-[10px] border border-line bg-surface p-6">
            <h2 className="font-heading text-lg font-medium text-ink">
              1. Photographs (2 to 6 to publish)
            </h2>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-line bg-paper px-4 py-6 text-center hover:border-primary/50">
              <ImagePlus className="mb-2 h-6 w-6 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium text-ink">Add more photos</span>
              <span className="mt-1 text-xs text-muted">
                First photo is marked front, second is marked back.
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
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
                      alt={`Garment photo ${index + 1}`}
                      className="aspect-[4/5] w-full object-cover"
                    />
                    <div className="flex items-center justify-between border-t border-line bg-surface px-1.5 py-1">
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

          <section className="space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h2 className="font-heading text-lg font-medium text-ink">2. Garment details</h2>

            <div className="space-y-1.5">
              <label htmlFor="edit-title" className="block text-xs font-medium text-ink">
                Title
              </label>
              <Input
                id="edit-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-desc" className="block text-xs font-medium text-ink">
                Description &amp; measurements
              </label>
              <textarea
                id="edit-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="edit-category" className="block text-xs font-medium text-ink">
                  Category
                </label>
                <Select value={category} onValueChange={(v) => setCategory(v as CategoryValue)}>
                  <SelectTrigger id="edit-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tops">Tops</SelectItem>
                    <SelectItem value="bottoms">Bottoms</SelectItem>
                    <SelectItem value="outerwear">Outerwear</SelectItem>
                    <SelectItem value="dresses">Dresses &amp; traditional</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-size" className="block text-xs font-medium text-ink">
                  Size
                </label>
                <Input
                  id="edit-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-condition" className="block text-xs font-medium text-ink">
                  Declared condition
                </label>
                <Select value={condition} onValueChange={(v) => setCondition(v as ConditionValue)}>
                  <SelectTrigger id="edit-condition">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Like New">Like New</SelectItem>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Fair">Fair</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="edit-colour" className="block text-xs font-medium text-ink">
                  Colour (optional)
                </label>
                <Input
                  id="edit-colour"
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  maxLength={40}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-area" className="block text-xs font-medium text-ink">
                  Approximate area
                </label>
                <Input
                  id="edit-area"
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
                <label htmlFor="edit-start-bid" className="block text-xs font-medium text-ink">
                  Starting bid (tokens)
                </label>
                <Input
                  id="edit-start-bid"
                  type="number"
                  min={1}
                  value={startingBid}
                  onChange={(e) => setStartingBid(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="sticky top-24 space-y-4 rounded-[10px] border border-line bg-surface p-6">
            <h2 className="font-heading text-xl font-medium text-ink">3. Save changes</h2>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-line bg-paper px-3.5 py-2.5 text-xs text-ink">
              <input
                type="checkbox"
                checked={genuineConfirmed}
                onChange={(e) => setGenuineConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#1F4D3A]"
              />
              <span>I confirm this garment is genuine and described accurately.</span>
            </label>

            <div className="space-y-2">
              {isDraft ? (
                <>
                  <Button
                    type="button"
                    className="w-full"
                    disabled={
                      updateListing.isPending ||
                      photos.length < 2 ||
                      !title.trim() ||
                      !genuineConfirmed
                    }
                    onClick={() => saveListing("active")}
                  >
                    {updateListing.isPending ? "Publishing..." : "Publish draft"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    disabled={updateListing.isPending || !title.trim()}
                    onClick={() => saveListing("draft")}
                  >
                    Save draft changes
                  </Button>
                </>
              ) : (
                <Button
                  type="submit"
                  className="w-full"
                  disabled={updateListing.isPending || photos.length < 2 || !title.trim()}
                >
                  {updateListing.isPending ? "Saving..." : "Save listing changes"}
                </Button>
              )}
              <Button variant="outline" className="w-full" asChild>
                <Link href={`/listings/${listing.id}`}>Cancel</Link>
              </Button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
