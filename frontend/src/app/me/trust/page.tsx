"use client";

import * as React from "react";
import Link from "next/link";
import { Award, CheckCircle2, Lock, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";

const TRUST_TIERS = [
  {
    level: "Level 1 — New Student",
    status: "completed" as const,
    limits: "Up to 2 active bids · 3 active listings · 100 token daily cap",
    requirement: "Verified university email",
  },
  {
    level: "Level 2 — Established Swapper",
    status: "current" as const,
    limits: "Up to 5 active bids · 8 active listings · 250 token daily cap",
    requirement: "3+ completed exchanges with ≥ 4.0★ average rating",
  },
  {
    level: "Level 3 — Trusted Member",
    status: "locked" as const,
    limits: "Unlimited active listings · 10 active bids · Trusted badge on profile",
    requirement: "10+ completed exchanges, ≥ 4.6★ rating, zero unresolved disputes",
  },
];

export default function TrustPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Trust Level & Limits"
        description="Your trust tier determines your active listing, bidding, and daily token limits."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/me">Back to Profile</Link>
          </Button>
        }
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-line bg-surface p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="font-heading text-lg font-semibold text-ink">
              Level 2 — Established Swapper
            </p>
            <p className="text-sm text-muted">
              5 completed exchanges · 4.8★ average rating · 0 open disputes
            </p>
          </div>
        </div>
        <StatusBadge status="active" label="Good Standing" />
      </div>

      <div className="mt-6 space-y-3">
        {TRUST_TIERS.map((tier) => (
          <div
            key={tier.level}
            className={`rounded-[12px] border p-4 ${
              tier.status === "current"
                ? "border-primary bg-surface"
                : "border-line bg-paper"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {tier.status === "completed" && (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                )}
                {tier.status === "current" && (
                  <Award className="h-4 w-4 text-primary" />
                )}
                {tier.status === "locked" && (
                  <Lock className="h-4 w-4 text-muted" />
                )}
                <h3 className="font-medium text-ink">{tier.level}</h3>
              </div>
              {tier.status === "current" && (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  Current Tier
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-ink">{tier.limits}</p>
            <p className="mt-1 text-xs text-muted">Requirement: {tier.requirement}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
