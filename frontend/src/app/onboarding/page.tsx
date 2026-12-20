"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { apiClient, parseApiError } from "@/lib/api/client";
import { ME_QUERY_KEY, useMe } from "@/lib/api/hooks";
import type { components } from "@/lib/api/schema";
import { cn } from "@/lib/utils";

type Category = NonNullable<
  components["schemas"]["PreferencesPatchRequest"]["categories"]
>[number];

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "tops", label: "Tops & knitwear" },
  { value: "bottoms", label: "Bottoms & denim" },
  { value: "outerwear", label: "Outerwear & coats" },
  { value: "dresses_traditional", label: "Dresses & traditional" },
];

const SIZES = ["XS", "S", "M", "L", "XL", "28", "30", "32", "34"];
const STYLE_TAGS = ["Linen", "Minimal", "Workwear", "Tailored", "Vintage", "Handloom", "Knitwear"];

export default function OnboardingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: me } = useMe();

  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [categories, setCategories] = React.useState<Category[]>(["tops", "outerwear"]);
  const [sizes, setSizes] = React.useState<string[]>(["M"]);
  const [styleTags, setStyleTags] = React.useState<string[]>(["Linen", "Minimal"]);
  const [city, setCity] = React.useState("Lahore");
  const [saving, setSaving] = React.useState(false);
  const [completed, setCompleted] = React.useState(false);

  React.useEffect(() => {
    if (me) {
      const prefs = me.profile.preferences;
      if (prefs.categories?.length) {
        setCategories(prefs.categories);
      }
      if (prefs.sizes?.length) {
        setSizes(prefs.sizes);
      }
      if (prefs.style_tags?.length) {
        setStyleTags(prefs.style_tags);
      }
      if (me.profile.city) {
        setCity(me.profile.city);
      }
    }
  }, [me]);

  function toggleCategory(cat: Category) {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  function toggleSize(size: string) {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  }

  function toggleTag(tag: string) {
    setStyleTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function finishOnboarding() {
    setSaving(true);
    try {
      const { error, response } = await apiClient.PATCH("/me/preferences", {
        body: {
          categories,
          sizes,
          style_tags: styleTags,
          city: city.trim() || null,
          onboarding_done: true,
        },
      });
      if (error) {
        toast({
          title: "Could not save preferences",
          description: parseApiError(response.status, error).message,
          variant: "destructive",
        });
        return;
      }

      // Seed initial wants from chosen categories & primary size so mutual match works immediately
      const primarySize = sizes[0] || "M";
      if (categories.length > 0) {
        await apiClient.PUT("/me/wants", {
          body: {
            items: categories.slice(0, 3).map((category) => ({
              category,
              size: primarySize,
              condition: "like_new" as const,
            })),
          },
        });
      }

      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      setCompleted(true);
    } finally {
      setSaving(false);
    }
  }

  if (completed) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="space-y-6 rounded-[10px] border border-line bg-surface p-8 text-center"
        >
          <motion.div
            initial={{ scale: 0.85, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-token-gold/40 bg-token-gold-soft text-token-gold"
          >
            <Lock className="h-7 w-7" aria-hidden="true" />
          </motion.div>

          <div className="space-y-2">
            <Badge variant="gold">Unworn Mall</Badge>
            <h1 className="font-heading text-3xl font-medium text-ink">
              Earn tokens at the Unworn Mall desk
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
              New accounts start with 0 tokens. Bring garments to the Unworn Mall desk to earn
              staff-confirmed tokens, or list pieces directly for swaps and bids.
            </p>
          </div>

          <div className="flex justify-center">
            <TokenTag amount={me?.wallet.available ?? 0} variant="compact" />
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button onClick={() => router.push("/mall")}>Explore Unworn Mall</Button>
            <Button variant="secondary" asChild>
              <Link href="/browse">Browse the rack</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader
        eyebrow={`Step ${step} of 3 • Wardrobe setup`}
        title="Tailor your Unworn rack"
        description="Tell us what fits and what you reach for most. We use this to rank your feed and surface mutual swap matches."
      />

      {/* Progress bar */}
      <div className="grid grid-cols-3 gap-2" aria-label="Onboarding progress">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={cn(
              "h-2 rounded-full transition-colors",
              idx <= step ? "bg-primary" : "bg-line"
            )}
          />
        ))}
      </div>

      <div className="rounded-[10px] border border-line bg-surface p-6 sm:p-8">
        {step === 1 ? (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-medium text-ink">
                Categories you wear
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CATEGORIES.map((cat) => {
                  const selected = categories.includes(cat.value);
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => toggleCategory(cat.value)}
                      aria-pressed={selected}
                      className={cn(
                        "flex min-h-12 items-center justify-between rounded-[10px] border px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-primary bg-sage text-primary"
                          : "border-line bg-paper text-ink hover:border-primary/40"
                      )}
                    >
                      <span>{cat.label}</span>
                      {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              <h2 className="font-heading text-xl font-medium text-ink">Your usual sizes</h2>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((size) => {
                  const selected = sizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => toggleSize(size)}
                      aria-pressed={selected}
                      className={cn(
                        "min-h-10 min-w-12 rounded-full border px-3.5 text-sm font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-line bg-paper text-ink hover:border-primary/40"
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-heading text-xl font-medium text-ink">
                Materials &amp; style notes
              </h2>
              <p className="text-sm text-muted">
                Pick a few tags you love. We&apos;ll also pre-fill your Wants list from your
                selected categories.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {STYLE_TAGS.map((tag) => {
                const selected = styleTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    aria-pressed={selected}
                    className={cn(
                      "min-h-10 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-primary bg-sage text-primary"
                        : "border-line bg-paper text-ink hover:border-primary/40"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-heading text-xl font-medium text-ink">
                Approximate city for handovers
              </h2>
              <p className="text-sm text-muted">
                Your exact address is never shared publicly — only a 1 km city area circle.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="onboarding-city" className="block text-xs font-medium text-ink">
                City
              </label>
              <Input
                id="onboarding-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore, Karachi, Islamabad..."
              />
            </div>

            <div className="rounded-[10px] border border-dashed border-line bg-paper p-4 text-sm text-muted">
              Next, you&apos;ll start with <strong className="text-ink">0 tokens</strong>{" "}
              and open your tailored rack.
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
          {step > 1 ? (
            <Button
              variant="secondary"
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <Button onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={finishOnboarding} disabled={saving}>
              {saving ? "Saving..." : "Finish & go to wardrobe"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
