"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, ShieldCheck, Wallet as WalletIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { StitchedDivider } from "@/components/StitchedDivider";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePreviewStore } from "@/lib/mocks/store";
import { cn } from "@/lib/utils";

const LEDGER_FILTERS = [
  { value: "all", label: "All entries" },
  { value: "grant", label: "Grants" },
  { value: "unlock", label: "Unlocks" },
  { value: "hold", label: "Holds" },
  { value: "release", label: "Releases" },
  { value: "transfer_in", label: "Earned" },
  { value: "transfer_out", label: "Spent" },
];

export default function WalletPage() {
  const { wallet, ledger } = usePreviewStore();
  const [filter, setFilter] = React.useState("all");

  const total = Math.max(1, wallet.available + wallet.held + wallet.locked);
  const availablePct = Math.round((wallet.available / total) * 100);
  const heldPct = Math.round((wallet.held / total) * 100);
  const lockedPct = Math.max(0, 100 - availablePct - heldPct);

  const visibleLedger =
    filter === "all" ? ledger : ledger.filter((row) => row.type === filter);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Append-only ledger"
        title="Token wallet"
        description="Every token movement runs inside a single database transaction with row locks. Available + Held + Locked always matches your ledger sum."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="outline">Preview data</Badge>
            <Button variant="secondary" asChild>
              <Link href="/browse">Browse with tokens</Link>
            </Button>
          </div>
        }
      />

      {/* Three balance cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[10px] border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Available
            </span>
            <WalletIcon className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-heading text-3xl font-medium text-ink tabular-nums">
              {wallet.available}
            </p>
            <TokenTag amount={wallet.available} variant="compact" />
          </div>
          <p className="mt-2 text-xs text-muted">
            Spendable right now for bids on active garments.
          </p>
        </div>

        <div className="rounded-[10px] border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Held in escrow
            </span>
            <ShieldCheck className="h-4 w-4 text-warning" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-heading text-3xl font-medium text-ink tabular-nums">
              {wallet.held}
            </p>
            <TokenTag amount={wallet.held} variant="held" />
          </div>
          <p className="mt-2 text-xs text-muted">
            Reserved for active bids and pending exchanges until handover settles.
          </p>
        </div>

        <div className="rounded-[10px] border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Locked balance
            </span>
            <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-heading text-3xl font-medium text-ink tabular-nums">
              {wallet.locked}
            </p>
            <TokenTag amount={wallet.locked} variant="locked" />
          </div>
          <p className="mt-2 text-xs text-muted">
            {wallet.locked > 0
              ? "Publish your first verified garment to unlock all 50 tokens."
              : "Tokens are earned through staff-confirmed Unworn Mall hand-ins."}
          </p>
        </div>
      </div>

      {/* Simple editorial usage summary bar */}
      <section className="space-y-3 rounded-[10px] border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-medium text-ink">Balance allocation</h2>
          <span className="text-xs text-muted tabular-nums">
            Total ledger sum: {wallet.available + wallet.held + wallet.locked} tok
          </span>
        </div>

        <div
          className="flex h-4 w-full overflow-hidden rounded-full border border-line bg-paper"
          role="img"
          aria-label={`Available ${availablePct}%, Held ${heldPct}%, Locked ${lockedPct}%`}
        >
          <div
            style={{ width: `${availablePct}%` }}
            className="bg-primary transition-all duration-300"
          />
          <div
            style={{ width: `${heldPct}%` }}
            className="bg-token-gold transition-all duration-300"
          />
          <div
            style={{ width: `${lockedPct}%` }}
            className="bg-line transition-all duration-300"
          />
        </div>

        <div className="flex flex-wrap gap-5 text-xs text-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Available ({availablePct}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-token-gold" />
            Held ({heldPct}%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            Locked ({lockedPct}%)
          </span>
        </div>
      </section>

      <StitchedDivider label="Ledger history" />

      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {LEDGER_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              aria-pressed={filter === f.value}
              className={cn(
                "min-h-9 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer",
                filter === f.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line bg-surface text-ink hover:bg-paper"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-[10px] border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium text-right">Net</th>
                <th className="px-4 py-3 font-medium text-right">Balance</th>
                <th className="px-4 py-3 font-medium text-right">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visibleLedger.map((entry) => (
                <tr key={entry.id} className="hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Badge variant="outline">{entry.type}</Badge>
                  </td>
                  <td className="px-4 py-3 text-ink">{entry.description}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-ink tabular-nums">
                    {entry.balanceAfter} tok
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted">
                    {entry.createdAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
