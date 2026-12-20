"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  HeartHandshake,
  Leaf,
  MailWarning,
  Settings,
  Shirt,
  Wallet,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { StitchedDivider } from "@/components/StitchedDivider";
import { TokenTag } from "@/components/TokenTag";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { apiClient, parseApiError } from "@/lib/api/client";
import { ME_QUERY_KEY, useMe } from "@/lib/api/hooks";

export default function MePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: me, isLoading, isError } = useMe();

  const [displayName, setDisplayName] = React.useState("");
  const [city, setCity] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [resending, setResending] = React.useState(false);

  React.useEffect(() => {
    if (me) {
      setDisplayName(me.profile.display_name);
      setCity(me.profile.city ?? "");
      setBio(me.profile.bio ?? "");
    }
  }, [me]);

  React.useEffect(() => {
    if (!isLoading && me === null) {
      router.replace("/login?next=/me");
    }
  }, [isLoading, me, router]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { error, response } = await apiClient.PATCH("/me/profile", {
        body: {
          display_name: displayName.trim(),
          city: city.trim() || null,
          bio: bio.trim() || null,
        },
      });
      if (error) {
        toast({
          title: "Could not save profile",
          description: parseApiError(response.status, error).message,
          variant: "destructive",
        });
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      toast({ title: "Profile updated", variant: "success" });
    } finally {
      setSaving(false);
    }
  }

  async function handleResendVerification() {
    if (!me) return;
    setResending(true);
    try {
      const { error, response } = await apiClient.POST("/auth/resend-verification", {
        body: { email: me.email },
      });
      if (error) {
        toast({
          title: "Resend failed",
          description: parseApiError(response.status, error).message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Verification link sent",
          description: "Check Mailpit (localhost:8025) in local dev.",
          variant: "success",
        });
      }
    } finally {
      setResending(false);
    }
  }

  if (isLoading || (!me && !isError)) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="rounded-[10px] border border-line bg-surface p-6 text-sm text-muted">
        Unable to load your profile. Make sure the FastAPI server is running on port 8000, or{" "}
        <Link href="/login" className="font-medium text-primary underline">
          sign in again
        </Link>
        .
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your account"
        title={me.profile.display_name}
        description={me.email}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={me.email_verified ? "verified" : "unverified"} />
            <Button variant="secondary" size="sm" asChild>
              <Link href="/settings">
                <Settings className="h-4 w-4" aria-hidden="true" />
                Settings
              </Link>
            </Button>
          </div>
        }
      />

      {!me.email_verified ? (
        <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-warning/40 bg-token-gold-soft p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-medium text-ink">Confirm your email to publish or bid</p>
              <p className="text-xs text-muted">
                You can browse and edit your wardrobe profile now. Verification unlocks publishing
                and offers.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleResendVerification}
            disabled={resending}
          >
            {resending ? "Sending..." : "Resend verification"}
          </Button>
        </div>
      ) : null}

      {/* Quick navigation cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/me/wants"
          className="rounded-[10px] border border-line bg-surface p-4 transition-colors hover:border-primary/40"
        >
          <HeartHandshake className="h-5 w-5 text-accent" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">Wants list</p>
          <p className="text-xs text-muted">Power mutual swap matching</p>
        </Link>
        <Link
          href="/me/listings"
          className="rounded-[10px] border border-line bg-surface p-4 transition-colors hover:border-primary/40"
        >
          <Shirt className="h-5 w-5 text-primary" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">My listings</p>
          <p className="text-xs text-muted">Manage drafts and active items</p>
        </Link>
        <Link
          href="/me/wishlist"
          className="rounded-[10px] border border-line bg-surface p-4 transition-colors hover:border-primary/40"
        >
          <Bookmark className="h-5 w-5 text-primary" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">Saved wishlist</p>
          <p className="text-xs text-muted">Pieces you are watching</p>
        </Link>
        <Link
          href="/me/impact"
          className="rounded-[10px] border border-line bg-surface p-4 transition-colors hover:border-primary/40"
        >
          <Leaf className="h-5 w-5 text-success" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">Impact totals</p>
          <p className="text-xs text-muted">Estimated CO₂ &amp; water saved</p>
        </Link>
      </div>

      <StitchedDivider label="Profile & wallet" />

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-[10px] border border-line bg-surface p-6 lg:col-span-7"
        >
          <h2 className="font-heading text-xl font-medium text-ink">Public details</h2>

          <div className="space-y-1.5">
            <label htmlFor="me-display-name" className="block text-xs font-medium text-ink">
              Display name
            </label>
            <Input
              id="me-display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              minLength={2}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="me-city" className="block text-xs font-medium text-ink">
              City
            </label>
            <Input
              id="me-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Lahore"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="me-bio" className="block text-xs font-medium text-ink">
              Wardrobe note
            </label>
            <textarea
              id="me-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Natural fibres, relaxed tailoring, and local swaps."
              className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-2 focus-visible:outline-primary"
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save profile"}
          </Button>
        </form>

        <aside className="space-y-4 rounded-[10px] border border-line bg-surface p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-medium text-ink">Wallet snapshot</h2>
            <Wallet className="h-5 w-5 text-token-gold" aria-hidden="true" />
          </div>

          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Available to bid</span>
              <TokenTag amount={me.wallet.available} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Held in escrow</span>
              <TokenTag amount={me.wallet.held} variant="held" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Locked balance</span>
              <TokenTag amount={me.wallet.locked} variant="locked" />
            </div>
          </div>

          <Button variant="secondary" className="w-full" asChild>
            <Link href="/wallet">Open full wallet &amp; ledger</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
