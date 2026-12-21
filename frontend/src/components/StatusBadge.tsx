import * as React from "react";

import { Badge, type BadgeProps } from "@/components/ui/badge";

export type UnwornStatus =
  | "published"
  | "draft"
  | "reserved"
  | "exchanged"
  | "removed"
  | "in_exchange"
  | "active"
  | "won"
  | "lost"
  | "expired"
  | "withdrawn"
  | "requested"
  | "item_selected"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "awaiting_handover"
  | "one_confirmed"
  | "completed"
  | "return_requested"
  | "disputed"
  | "verified"
  | "unverified";

const STATUS_MAP: Record<
  UnwornStatus,
  { label: string; variant: NonNullable<BadgeProps["variant"]> }
> = {
  published: { label: "Available", variant: "sage" },
  draft: { label: "Draft", variant: "outline" },
  reserved: { label: "Reserved", variant: "warning" },
  exchanged: { label: "Exchanged", variant: "default" },
  removed: { label: "Removed", variant: "outline" },
  in_exchange: { label: "In exchange", variant: "warning" },
  active: { label: "Active bid", variant: "sage" },
  won: { label: "Won", variant: "success" },
  lost: { label: "Outbid", variant: "outline" },
  expired: { label: "Expired", variant: "outline" },
  withdrawn: { label: "Withdrawn", variant: "outline" },
  requested: { label: "Swap requested", variant: "warning" },
  item_selected: { label: "Item picked", variant: "terracotta" },
  confirmed: { label: "Confirmed", variant: "success" },
  declined: { label: "Declined", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "outline" },
  awaiting_handover: { label: "Awaiting handover", variant: "warning" },
  one_confirmed: { label: "One confirmed", variant: "terracotta" },
  completed: { label: "Completed", variant: "success" },
  return_requested: { label: "Return requested", variant: "warning" },
  disputed: { label: "Disputed", variant: "danger" },
  verified: { label: "Verified", variant: "success" },
  unverified: { label: "Unverified", variant: "warning" },
};

export interface StatusBadgeProps {
  status: UnwornStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status] ?? { label: status, variant: "outline" as const };
  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}
