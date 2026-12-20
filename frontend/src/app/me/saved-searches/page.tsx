"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, BellOff, Plus, Search, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";

interface SavedSearch {
  id: string;
  query: string;
  category: string;
  size: string;
  alertsEnabled: boolean;
  matchesCount: number;
}

const INITIAL_SEARCHES: SavedSearch[] = [
  {
    id: "ss-1",
    query: "Denim Jacket",
    category: "Outerwear",
    size: "M",
    alertsEnabled: true,
    matchesCount: 3,
  },
  {
    id: "ss-2",
    query: "Linen Shirt",
    category: "Tops",
    size: "L",
    alertsEnabled: false,
    matchesCount: 1,
  },
];

export default function SavedSearchesPage() {
  const { toast } = useToast();
  const [searches, setSearches] = React.useState<SavedSearch[]>(INITIAL_SEARCHES);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [size, setSize] = React.useState("Any");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearches((prev) => [
      {
        id: `ss-${Date.now()}`,
        query: query.trim(),
        category,
        size,
        alertsEnabled: true,
        matchesCount: 0,
      },
      ...prev,
    ]);
    setQuery("");
    toast({
      title: "Search saved",
      description: "You will be notified when matching garments are listed.",
    });
  }

  function toggleAlert(id: string) {
    setSearches((prev) =>
      prev.map((s) => (s.id === id ? { ...s, alertsEnabled: !s.alertsEnabled } : s))
    );
  }

  function removeSearch(id: string) {
    setSearches((prev) => prev.filter((s) => s.id !== id));
    toast({ title: "Saved search removed" });
  }

  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Saved Searches & Alerts"
        description="Save frequent filters and get notified when matching campus listings appear."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/me">Back to Profile</Link>
          </Button>
        }
      />

      <form
        onSubmit={handleAdd}
        className="mt-6 grid gap-3 rounded-[12px] border border-line bg-surface p-4 sm:grid-cols-4"
      >
        <Input
          placeholder="Keyword (e.g. Hoodie)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          required
          className="sm:col-span-2"
        />
        <Input
          placeholder="Size (e.g. M)"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        />
        <Button type="submit" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Save Search
        </Button>
      </form>

      <div className="mt-6 space-y-3">
        {searches.map((s) => (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-primary" />
                <Link
                  href={`/browse?q=${encodeURIComponent(s.query)}`}
                  className="font-medium text-ink hover:text-primary"
                >
                  {s.query}
                </Link>
                {s.matchesCount > 0 && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {s.matchesCount} new
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">
                Category: {s.category} · Size: {s.size}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleAlert(s.id)}
                className="gap-1.5"
              >
                {s.alertsEnabled ? (
                  <>
                    <Bell className="h-4 w-4 text-primary" />
                    Alerts On
                  </>
                ) : (
                  <>
                    <BellOff className="h-4 w-4 text-muted" />
                    Alerts Off
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete saved search"
                onClick={() => removeSearch(s.id)}
              >
                <Trash2 className="h-4 w-4 text-muted hover:text-destructive" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
