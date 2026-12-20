"use client";

import Link from "next/link";
import { ArrowLeftRight, Bell, Coins, Package, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePreviewStore } from "@/lib/mocks/store";
import { cn } from "@/lib/utils";

const CATEGORY_ICON = {
  bid: Coins,
  swap: ArrowLeftRight,
  exchange: Package,
  wallet: ShieldCheck,
};

export default function NotificationsPage() {
  const { notifications, markNotificationsRead } = usePreviewStore();
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Activity feed"
        title="Notifications"
        description="Updates on active bids, mutual swap matches, handover confirmations, and Mall hand-in credits."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="outline">Preview</Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={markNotificationsRead}
              disabled={unreadCount === 0}
            >
              Mark all read ({unreadCount})
            </Button>
          </div>
        }
      />

      <ul className="divide-y divide-line rounded-[10px] border border-line bg-surface">
        {notifications.map((item) => {
          const Icon = CATEGORY_ICON[item.category] ?? Bell;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className={cn(
                  "flex items-start gap-4 px-5 py-4 transition-colors hover:bg-paper/70",
                  item.unread && "bg-paper/50"
                )}
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    {item.unread ? <Badge variant="terracotta">New</Badge> : null}
                  </div>
                  <p className="text-xs leading-relaxed text-muted">{item.body}</p>
                  <p className="text-[11px] text-muted">{item.timestamp}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
