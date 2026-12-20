"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  ShieldAlert,
  ShieldCheck,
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
  type FullListing,
} from "@/lib/mocks/marketplace";
import { useCreateListing } from "@/lib/api/listings";
import { usePreviewStore } from "@/lib/mocks/store";
import { cn } from "@/lib/utils";

interface UploadedPhoto {
  id: string;
  name: string;
  url: string;
}

interface PrecheckResult {
  integrityPassed: boolean;
  integrityReason: string;
  defectLabel: "no_defect" | "defect";
  defectClass: "clean" | "stain" | "tear" | "crease";
  confidence: number;
  conditionMismatch: boolean;
  contested: boolean;
  suggestedLow: number;
  suggestedHigh: number;
  stub: true;
}

function deterministicDefectFromNames(
  names: string[],
  declared: GarmentCondition
): Omit<PrecheckResult, "integrityPassed" | "integrityReason" | "contested" | "suggestedLow" | "suggestedHigh"> {
  const joined = names.join("|").toLowerCase();
  let hash = 0;
  for (let i = 0; i < joined.length; i += 1) {
    hash = (hash * 31 + joined.charCodeAt(i)) >>> 0;
  }

  const classes: ("stain" | "tear" | "crease")[] = ["stain", "tear", "crease"];
  const forceDefect = joined.includes("stain") || joined.includes("tear") || joined.includes("corduroy") || hash % 3 === 0;
  const defectClass = forceDefect ? classes[hash % classes.length] : "clean";
  const defectLabel = forceDefect ? "defect" : "no_defect";
  const confidence = Number((0.76 + (hash % 21) / 100).toFixed(2));
  const conditionMismatch =
    defectLabel === "defect" && (declared === "new" || declared === "like_new");

  return {
    defectLabel,
    defectClass,
    confidence,
    conditionMismatch,
    stub: true,
  };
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
  const [acceptsBids, setAcceptsBids] = React.useState(true);
  const [acceptsSwap, setAcceptsSwap] = React.useState(true);
  const [startingBid, setStartingBid] = React.useState("24");
  const [simulateIntegrityFail, setSimulateIntegrityFail] = React.useState(false);

  const [precheck, setPrecheck] = React.useState<PrecheckResult | null>(null);
  const [checking, setChecking] = React.useState(false);

  const bidRange = STARTING_BID_TABLE[category][condition];

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const next: UploadedPhoto[] = [];
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      next.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: file.name,
        url: URL.createObjectURL(file),
      });
    });
    setPhotos((prev) => [...prev, ...next].slice(0, 6));
    setPrecheck(null);
  }

  function addSamplePhotos() {
    setPhotos([
      { id: "sample-1", name: "linen-overshirt.jpg", url: "/demo/linen-overshirt.jpg" },
      { id: "sample-2", name: "oatmeal-cardigan.jpg", url: "/demo/oatmeal-cardigan.jpg" },
    ]);
    setPrecheck(null);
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
    setPrecheck(null);
  }

  function runPrecheck(overrideCondition?: GarmentCondition) {
    if (photos.length < 2) {
      toast({
        title: "Add at least 2 photos",
        description: "Clear front and detail photos are required before checking.",
        variant: "destructive",
      });
      return;
    }
    const targetCondition = overrideCondition ?? condition;
    setChecking(true);
    setTimeout(() => {
      const defect = deterministicDefectFromNames(
        photos.map((p) => p.name),
        targetCondition
      );
      const range = STARTING_BID_TABLE[category][targetCondition];
      setPrecheck({
        ...defect,
        integrityPassed: !simulateIntegrityFail,
        integrityReason: simulateIntegrityFail
          ? "Simulated X-Force-Integrity-Fail check triggered."
          : "Original garment photos verified (stub integrity service).",
        contested: false,
        suggestedLow: range.low,
        suggestedHigh: range.high,
      });
      setChecking(false);
    }, 300);
  }

  function handleCorrectCondition() {
    setCondition("good");
    runPrecheck("good");
    toast({ title: "Condition updated to Good", variant: "success" });
  }

  function handleContestResult() {
    setPrecheck((prev) => (prev ? { ...prev, contested: true, conditionMismatch: false } : prev));
    toast({
      title: "Result contested",
      description: "Marked for buyer transparency alongside your declared condition.",
    });
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!precheck || !precheck.integrityPassed) return;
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
        accepts_swaps: acceptsSwap,
        accepts_bids: acceptsBids,
        starting_bid: numericStart,
        genuine_confirmed: true,
        approximate_area: "Islamabad",
        status: "active",
        photos: photos.map((p, idx) => ({
          url: p.url,
          role: idx === 0 ? "front" : idx === 1 ? "back" : "extra",
        })),
      });
      toast({
        title: "Garment published",
        description: "Listed on the rack. Check your item page.",
        variant: "success",
      });
      router.push(`/listings/${created.id}`);
    } catch (err) {
      toast({
        title: "Could not publish listing",
        description: err instanceof Error ? err.message : "Please check your fields and try again.",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Create listing"
        title="List a garment"
        description="Upload at least two clear photos, run the condition precheck, and choose whether to accept token bids, direct swaps, or both."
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
                    setPrecheck(null);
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
                    setPrecheck(null);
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
                3. Condition check
              </h2>
              <Badge variant="outline">Demo model</Badge>
            </div>

            <p className="text-xs leading-relaxed text-muted">
              Runs the listing integrity service and defect classifier stub before publishing.
              The trained PyTorch CNN replaces this stub in Phase 2.
            </p>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={simulateIntegrityFail}
                onChange={(e) => {
                  setSimulateIntegrityFail(e.target.checked);
                  setPrecheck(null);
                }}
                className="accent-[#B3382C]"
              />
              <span>Simulate integrity failure (test X-Force-Integrity-Fail)</span>
            </label>

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => runPrecheck()}
              disabled={checking}
            >
              {checking ? "Running precheck..." : "Run condition & integrity check"}
            </Button>

            {precheck ? (
              <div className="space-y-3 border-t border-line pt-4">
                {/* Integrity result */}
                <div
                  className={cn(
                    "flex items-start gap-2.5 rounded-[10px] border p-3 text-xs",
                    precheck.integrityPassed
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-danger/35 bg-danger/5 text-danger"
                  )}
                >
                  {precheck.integrityPassed ? (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-semibold">
                      {precheck.integrityPassed ? "Integrity check passed" : "Integrity check failed"}
                    </p>
                    <p className="mt-0.5 text-ink">{precheck.integrityReason}</p>
                  </div>
                </div>

                {/* Defect stub output */}
                <div className="rounded-[10px] border border-line bg-paper p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">
                      Classifier: <code>{precheck.defectLabel}</code> ({precheck.defectClass})
                    </span>
                    <span className="tabular-nums text-muted">
                      {Math.round(precheck.confidence * 100)}% conf.
                    </span>
                  </div>
                  <p className="mt-1 text-muted tabular-nums">
                    Recommended starting bid: {precheck.suggestedLow}–{precheck.suggestedHigh} tok
                  </p>
                </div>

                {/* Mismatch warning */}
                {precheck.conditionMismatch ? (
                  <div className="space-y-2.5 rounded-[10px] border border-warning/40 bg-token-gold-soft p-3 text-xs">
                    <div className="flex items-start gap-2 text-ink">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                      <p>
                        Potential <strong>{precheck.defectClass}</strong> detected while condition is
                        set to <strong>{condition.replace("_", " ")}</strong>.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={handleCorrectCondition}>
                        Correct condition
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleContestResult}
                      >
                        Contest result
                      </Button>
                    </div>
                  </div>
                ) : precheck.contested ? (
                  <p className="flex items-center gap-1.5 text-xs text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Defect check contested and noted on listing.
                  </p>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={!precheck || !precheck.integrityPassed || !title.trim() || !description.trim()}
            >
              Publish garment
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
