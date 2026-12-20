"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Settings, Shield, Users } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { usePreviewStore } from "@/lib/mocks/store";

export default function AdminPage() {
  const { toast } = useToast();
  const {
    listings,
    exchanges,
    disputes,
    economySettings,
    resolveDispute,
    updateEconomySettings,
  } = usePreviewStore();

  const [form, setForm] = React.useState(economySettings);
  const [savingSettings, setSavingSettings] = React.useState(false);

  React.useEffect(() => {
    setForm(economySettings);
  }, [economySettings]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      // Wired to /api/admin/settings when Module 4/Admin endpoint is live; falls back cleanly to preview store
      try {
        await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(form),
        });
      } catch {
        // Ignore when backend /admin/settings is not mounted yet
      }

      updateEconomySettings(form);
      toast({
        title: "Economy settings saved",
        description: `Bid window ${form.bid_window_hours}h`,
        variant: "success",
      });
    } finally {
      setSavingSettings(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Moderation & economy"
        title="Admin console"
        description="Review disputed exchanges with evidence, inspect flagged listings, and tune token economy parameters."
        action={<Badge variant="outline">Preview + Settings form</Badge>}
      />

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="disputes">Disputes ({disputes.length})</TabsTrigger>
          <TabsTrigger value="listings">Listings ({listings.length})</TabsTrigger>
          <TabsTrigger value="settings">Economy settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[10px] border border-line bg-surface p-5">
              <Users className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="mt-3 font-heading text-3xl font-medium text-ink tabular-nums">6</p>
              <p className="text-xs text-muted">Verified demo accounts</p>
            </div>
            <div className="rounded-[10px] border border-line bg-surface p-5">
              <Shield className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="mt-3 font-heading text-3xl font-medium text-ink tabular-nums">
                {exchanges.length}
              </p>
              <p className="text-xs text-muted">Tracked escrow exchanges</p>
            </div>
            <div className="rounded-[10px] border border-line bg-surface p-5">
              <AlertTriangle className="h-5 w-5 text-danger" aria-hidden="true" />
              <p className="mt-3 font-heading text-3xl font-medium text-ink tabular-nums">
                {disputes.filter((d) => d.status === "open").length}
              </p>
              <p className="text-xs text-muted">Open disputes awaiting review</p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="disputes" className="space-y-4">
          {disputes.map((dispute) => (
            <article
              key={dispute.id}
              className="space-y-4 rounded-[10px] border border-line bg-surface p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-xl font-medium text-ink">
                      {dispute.listingTitle}
                    </h2>
                    <Badge
                      variant={
                        dispute.status === "open"
                          ? "danger"
                          : "success"
                      }
                    >
                      {dispute.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Exchange #{dispute.exchangeId} • {dispute.sellerName} (seller) vs{" "}
                    {dispute.buyerName} (buyer) • {dispute.amount} tok held
                  </p>
                </div>
              </div>

              <p className="text-sm text-ink">{dispute.reason}</p>

              {/* Evidence viewer */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-[10px] border border-line bg-paper p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Photos
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {dispute.photos.map((src, idx) => (
                      <img
                        key={src + idx}
                        src={src}
                        alt={`Dispute evidence photo ${idx + 1}`}
                        className="aspect-[4/5] w-full rounded-[6px] object-cover"
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2 rounded-[10px] border border-line bg-paper p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Chat log excerpt
                  </p>
                  <div className="space-y-2 text-xs">
                    {dispute.chatExcerpt.map((line, i) => (
                      <div key={i} className="rounded-[8px] border border-line bg-surface p-2">
                        <p className="font-medium text-ink">{line.sender}</p>
                        <p className="text-muted">{line.text}</p>
                        <p className="mt-0.5 text-[10px] text-muted">{line.time}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 rounded-[10px] border border-line bg-paper p-3.5 text-xs">
                  <p className="font-semibold uppercase tracking-wider text-muted">
                    Handover confirmations
                  </p>
                  <p className="text-ink">{dispute.confirmations.seller}</p>
                  <p className="text-ink">{dispute.confirmations.buyer}</p>
                </div>
              </div>

              {dispute.status === "open" ? (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      resolveDispute(dispute.id, "resolved_refund");
                      toast({ title: "Refunded buyer", variant: "success" });
                    }}
                  >
                    Refund {dispute.amount} tok to buyer
                  </Button>
                  <Button
                    onClick={() => {
                      resolveDispute(dispute.id, "resolved_release");
                      toast({ title: "Released escrow to seller", variant: "success" });
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Release to seller
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </TabsContent>

        <TabsContent value="listings">
          <div className="overflow-x-auto rounded-[10px] border border-line bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-paper text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Garment</th>
                  <th className="px-4 py-3 font-medium">Seller</th>
                  <th className="px-4 py-3 font-medium">Condition</th>
                  <th className="px-4 py-3 font-medium">Defect stub</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {listings.map((item) => (
                  <tr key={item.id} className="hover:bg-paper/60">
                    <td className="px-4 py-3 font-medium text-ink">{item.title}</td>
                    <td className="px-4 py-3 text-muted">{item.sellerName}</td>
                    <td className="px-4 py-3 text-muted">{item.condition}</td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {item.defectStubResult.label} ({item.defectStubResult.defectClass})
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{item.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <form
            onSubmit={handleSaveSettings}
            className="max-w-xl space-y-4 rounded-[10px] border border-line bg-surface p-6"
          >
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-heading text-xl font-medium text-ink">
                Economy parameters
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="adm-bid-win" className="text-xs font-medium text-ink">
                  Bid window (hours)
                </label>
                <Input
                  id="adm-bid-win"
                  type="number"
                  value={form.bid_window_hours}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, bid_window_hours: Number(e.target.value) || 1 }))
                  }
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="adm-ret-win" className="text-xs font-medium text-ink">
                  Return window (hours)
                </label>
                <Input
                  id="adm-ret-win"
                  type="number"
                  value={form.return_window_hours}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, return_window_hours: Number(e.target.value) || 1 }))
                  }
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="adm-auto-days" className="text-xs font-medium text-ink">
                  Auto-confirm (days)
                </label>
                <Input
                  id="adm-auto-days"
                  type="number"
                  value={form.auto_confirm_days}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, auto_confirm_days: Number(e.target.value) || 1 }))
                  }
                  className="tabular-nums"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="adm-max-bid" className="text-xs font-medium text-ink">
                  Max starting bid cap (tokens)
                </label>
                <Input
                  id="adm-max-bid"
                  type="number"
                  value={form.max_starting_bid}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, max_starting_bid: Number(e.target.value) || 1 }))
                  }
                  className="tabular-nums"
                />
              </div>
            </div>

            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? "Saving..." : "Save economy settings"}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
