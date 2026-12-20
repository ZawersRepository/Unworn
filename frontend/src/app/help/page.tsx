"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, HelpCircle, Shield, Coins, RefreshCw } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  {
    icon: Coins,
    title: "How Tokens Work (Unworn Mall Economy)",
    body: "Tokens are earned only by handing in garments at the Unworn Mall desk, where staff value each item. Tokens are spent on peer-to-peer bids or on Mall stock purchases (which permanently remove tokens from circulation).",
  },
  {
    icon: RefreshCw,
    title: "Physical Handover, Returns & Disputes",
    body: "All exchanges are completed in person on campus. Inspect the garment before confirming handover. If an item does not match its listing, you may refuse it on the spot or open a dispute within the return window.",
  },
  {
    icon: Shield,
    title: "Location Privacy & Safety",
    body: "Listing maps show only approximate campus zones, never exact dorm or home addresses. Meet in public campus areas or at the Unworn Mall desk for handovers.",
  },
  {
    icon: BookOpen,
    title: "Community & Listing Guidelines",
    body: "Only list garments you own and can hand over. Fake-photo screening is out of scope; Unworn relies on physical handover inspection, community reports, and Admin review.",
  },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Help & Policies"
        description="Everything you need to know about Unworn tokens, Mall hand-ins, handovers, and safety."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/browse">Back to Browse</Link>
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <div
              key={sec.title}
              className="rounded-[12px] border border-line bg-surface p-5"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-5 w-5 text-primary" />
                <h2 className="font-heading text-base font-semibold text-ink">
                  {sec.title}
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{sec.body}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between rounded-[12px] border border-line bg-paper p-4">
        <div className="flex items-center gap-2.5 text-sm text-ink">
          <HelpCircle className="h-4 w-4 text-primary" />
          <span>Need to report a listing, user, or review?</span>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href="/exchanges">View My Exchanges</Link>
        </Button>
      </div>
    </div>
  );
}
