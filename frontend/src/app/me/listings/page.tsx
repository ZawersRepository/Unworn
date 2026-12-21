"use client";

import * as React from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { TokenTag } from "@/components/TokenTag";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useDeleteListing, useMyListings } from "@/lib/api/listings";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Drafts" },
  { value: "in_exchange", label: "In exchange" },
  { value: "exchanged", label: "Exchanged" },
] as const;

export default function MyListingsPage() {
  const { toast } = useToast();
  const { data: mine, isLoading, isError, error } = useMyListings();
  const deleteListing = useDeleteListing();
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  const filteredMine = React.useMemo(() => {
    const rows = mine ?? [];
    if (statusFilter === "all") return rows;
    return rows.filter((item) => item.status === statusFilter);
  }, [mine, statusFilter]);

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteListing.mutateAsync(id);
      toast({
        title: "Listing deleted",
        description: `"${title}" was removed from your wardrobe.`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete listing.";
      toast({
        title: "Delete failed",
        description: message,
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Your wardrobe"
        title="My listings"
        description="Manage garments you have listed, view status, or add a new piece."
        action={
          <Button asChild>
            <Link href="/sell">
              <Plus className="h-4 w-4" aria-hidden="true" />
              List a garment
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="py-12 text-center text-sm text-muted">Loading your listings...</div>
      ) : isError ? (
        <EmptyState
          title="Could not load listings"
          description={
            error instanceof Error
              ? error.message
              : "Please sign in and try again."
          }
          action={
            <Button asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          }
        />
      ) : !mine || mine.length === 0 ? (
        <EmptyState
          title="No listings published yet"
          description="Publish garments from your closet to trade via direct swaps or token bids."
          action={
            <Button asChild>
              <Link href="/sell">Create your first listing</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
              const count =
                tab.value === "all"
                  ? mine.length
                  : mine.filter((i) => i.status === tab.value).length;
              const active = statusFilter === tab.value;
              return (
                <Button
                  key={tab.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label} ({count})
                </Button>
              );
            })}
          </div>

          {filteredMine.length === 0 ? (
            <EmptyState
              title="No listings in this status"
              description="Switch tabs to view your other garments."
            />
          ) : (
            <div className="grid gap-4">
              {filteredMine.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    {item.main_photo_url ? (
                      <img
                        src={item.main_photo_url}
                        alt={item.title}
                        className="h-24 w-20 shrink-0 rounded-[8px] object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-[8px] bg-surface-muted text-xs text-muted">
                        No photo
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={
                            item.status === "draft"
                              ? `/listings/${item.id}/edit`
                              : `/listings/${item.id}`
                          }
                          className="font-heading text-lg font-medium text-ink hover:text-primary"
                        >
                          {item.title}
                        </Link>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="text-xs text-muted">
                        Size {item.size} • {item.condition} •{" "}
                        <span className="capitalize">{item.category}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    {item.accepts_bids && item.starting_bid !== null ? (
                      <TokenTag amount={item.starting_bid} />
                    ) : (
                      <Badge variant="sage">Swap only</Badge>
                    )}
                    {(item.status === "active" || item.status === "draft") && (
                      <Button variant="secondary" size="sm" asChild>
                        <Link href={`/listings/${item.id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                      </Button>
                    )}
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/listings/${item.id}`}>View</Link>
                    </Button>
                    {(item.status === "active" || item.status === "draft") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id, item.title)}
                        disabled={deleteListing.isPending}
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="h-4 w-4 text-muted hover:text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
