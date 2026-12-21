"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  CreditCard,
  Lock,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  createInitialDemoSubscription,
  DEMO_PLANS,
  FREE_ACTIONS,
  PAID_ACTIONS,
  subscriptionDemoProvider,
  type SubscriptionAccessStatus,
  type SubscriptionPlan,
  type SubscriptionState,
} from "@/lib/api/subscriptions";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const STATUS_META: Record<
  SubscriptionAccessStatus,
  { label: string; variant: "default" | "sage" | "outline" | "secondary" }
> = {
  trial: { label: "Free Trial Active", variant: "sage" },
  active: { label: "Subscription Active", variant: "default" },
  grace: { label: "Grace Period", variant: "outline" },
  cancelled: { label: "Cancelled (Access Until End)", variant: "secondary" },
  expired: { label: "Access Ended", variant: "outline" },
  complimentary: { label: "Complimentary Access", variant: "sage" },
};

export default function PlansPage() {
  const { toast } = useToast();
  const [plans] = React.useState<SubscriptionPlan[]>(DEMO_PLANS);
  const [sub, setSub] = React.useState<SubscriptionState>(() =>
    createInitialDemoSubscription()
  );
  const [checkoutPlan, setCheckoutPlan] = React.useState<SubscriptionPlan | null>(
    null
  );
  const [simulatedOutcome, setSimulatedOutcome] = React.useState<
    "succeeded" | "declined" | "unavailable"
  >("succeeded");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const statusMeta = STATUS_META[sub.status];

  async function handleConfirmCheckout() {
    if (!checkoutPlan) return;
    setIsSubmitting(true);
    try {
      const { state, payment } = await subscriptionDemoProvider.subscribe(sub, {
        plan_id: checkoutPlan.id,
        simulate_outcome: simulatedOutcome,
      });
      setSub(state);
      setCheckoutPlan(null);

      if (payment.status === "declined") {
        toast({
          title: "Payment declined (Test Mode)",
          description:
            "No access was changed. Your earlier access remains as it was.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Subscription active (Test Mode)",
          description: `${checkoutPlan.name} recorded with receipt ${payment.receipt_code}. No real money was charged.`,
        });
      }
    } catch (err) {
      toast({
        title: "Payment service unavailable",
        description:
          err instanceof Error ? err.message : "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancel() {
    const next = await subscriptionDemoProvider.cancelRenewal(sub);
    setSub(next);
    toast({
      title: "Renewal cancelled",
      description: `Your access stays active until ${formatDate(next.period_end)}.`,
    });
  }

  async function handleResume() {
    const next = await subscriptionDemoProvider.resumeRenewal(sub);
    setSub(next);
    toast({
      title: "Renewal resumed",
      description: `Auto-renewal is back on for ${next.plan_name ?? "your plan"}.`,
    });
  }

  return (
    <div className="mx-auto max-w-[1000px] space-y-8 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="M9 — Access & billing"
        title="Plans & Subscription"
        description="Manage your marketplace access, free trial, renewal preferences, and test-mode payments."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {sub.is_demo_data && <Badge variant="outline">Demo data (non-persistent)</Badge>}
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          </div>
        }
      />

      {/* Test mode & separation from tokens notice (SRS BR-33, BR-39, CON-13) */}
      <div className="flex items-start gap-3 rounded-[12px] border border-line bg-paper p-4 text-sm text-muted">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          <span className="font-medium text-ink">Test Mode Only:</span> Version 1 runs
          simulated payments with no real money charged. Subscriptions unlock marketplace
          actions and never create, buy, sell, or convert tokens.
        </p>
      </div>

      {/* Current access status panel */}
      <section className="rounded-[12px] border border-line bg-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Current Access Status
            </h2>
            <p className="text-sm text-muted">
              {sub.status === "trial" &&
                `Your 14-day free trial runs until ${formatDate(sub.period_end)}.`}
              {sub.status === "active" &&
                `${sub.plan_name} plan active through ${formatDate(sub.period_end)}. Next renewal: ${formatDate(sub.next_renewal_at)} (PKR ${sub.next_renewal_amount_pkr}).`}
              {sub.status === "cancelled" &&
                `Renewal cancelled. You keep full access until ${formatDate(sub.period_end)}.`}
              {sub.status === "grace" &&
                `Renewal payment failed. Access continues during grace period until ${formatDate(sub.grace_ends_at)}.`}
              {sub.status === "expired" &&
                "Your access has ended. Browsing, chat, Mall hand-ins, and open exchanges remain free."}
              {sub.status === "complimentary" &&
                `Complimentary access granted through ${formatDate(sub.period_end)}.`}
            </p>
            {sub.payment_method && (
              <p className="flex items-center gap-1.5 pt-1 text-xs text-muted">
                <CreditCard className="h-3.5 w-3.5" />
                {sub.payment_method.brand} •••• {sub.payment_method.last4}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {sub.status === "active" && (
              <Button variant="outline" size="sm" onClick={handleCancel}>
                Cancel renewal
              </Button>
            )}
            {sub.status === "cancelled" && (
              <Button variant="secondary" size="sm" onClick={handleResume}>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Resume renewal
              </Button>
            )}
            {/* Dev preview state toggles */}
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted"
              onClick={() =>
                setSub((prev) => ({
                  ...prev,
                  status: prev.status === "expired" ? "trial" : "expired",
                  has_access: prev.status === "expired",
                }))
              }
            >
              Preview {sub.status === "expired" ? "trial" : "expired"} state
            </Button>
          </div>
        </div>
      </section>

      {/* Plan selection cards */}
      <section className="grid gap-6 md:grid-cols-2">
        {plans.map((plan) => {
          const isCurrentPlan = sub.plan_id === plan.id && sub.status === "active";
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-[12px] border p-6 ${
                plan.highlighted
                  ? "border-primary bg-surface shadow-sm"
                  : "border-line bg-surface"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-xl font-semibold text-ink">
                  {plan.name}
                </h3>
                {plan.highlighted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Best value
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-heading text-3xl font-bold text-ink">
                  PKR {plan.price_pkr}
                </span>
                <span className="text-sm text-muted">
                  / {plan.length_days} days
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>

              <ul className="mt-5 space-y-2 text-sm text-ink">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>All paid marketplace actions included</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Cancel renewal anytime; access lasts to period end</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>No exchange fees — tokens stay separate</span>
                </li>
              </ul>

              <div className="mt-auto pt-6">
                {isCurrentPlan ? (
                  <Button disabled variant="outline" className="w-full">
                    Current Plan
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.highlighted ? "default" : "outline"}
                    onClick={() => {
                      setSimulatedOutcome("succeeded");
                      setCheckoutPlan(plan);
                    }}
                  >
                    {sub.status === "trial"
                      ? `Choose ${plan.name} (starts after trial)`
                      : `Switch to ${plan.name}`}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Paid vs Free actions comparison (SRS BR-35, UC-55) */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[12px] border border-line bg-surface p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-base font-semibold text-ink">
              Actions requiring access
            </h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-muted">
            {PAID_ACTIONS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[12px] border border-line bg-surface p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <h3 className="font-heading text-base font-semibold text-ink">
              Always free actions
            </h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-muted">
            {FREE_ACTIONS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Payment history */}
      <section className="rounded-[12px] border border-line bg-surface p-6">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-primary" />
          <h3 className="font-heading text-base font-semibold text-ink">
            Payment history
          </h3>
        </div>
        {sub.payments.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No payments recorded yet. Choose a plan above to test checkout.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line text-sm">
            {sub.payments.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-medium text-ink">
                    {p.plan_name} — PKR {p.amount_pkr}
                  </p>
                  <p className="text-xs text-muted">
                    Receipt {p.receipt_code} • {formatDate(p.created_at)} • Test mode
                  </p>
                </div>
                <Badge variant={p.status === "succeeded" ? "sage" : "outline"}>
                  {p.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Test-mode checkout modal */}
      <Dialog
        open={Boolean(checkoutPlan)}
        onOpenChange={(open) => !open && setCheckoutPlan(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Subscription (Test Mode)</DialogTitle>
            <DialogDescription>
              Simulated payment gateway for {checkoutPlan?.name}. No real payment is
              processed.
            </DialogDescription>
          </DialogHeader>
          {checkoutPlan && (
            <div className="space-y-4">
              <div className="space-y-2 rounded-[10px] border border-line bg-paper p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Plan</span>
                  <span className="font-medium text-ink">
                    {checkoutPlan.name} ({checkoutPlan.length_days} days)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Amount</span>
                  <span className="font-medium text-ink">
                    PKR {checkoutPlan.price_pkr}
                  </span>
                </div>
                <p className="pt-1 text-xs text-muted">
                  Cancelling stops renewal; no refund for a period already paid. Tokens and
                  listings are never affected.
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-xs font-medium text-muted">
                  Simulate payment result (dev only)
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["succeeded", "declined", "unavailable"] as const).map((mode) => (
                    <Button
                      key={mode}
                      type="button"
                      size="sm"
                      variant={simulatedOutcome === mode ? "default" : "outline"}
                      onClick={() => setSimulatedOutcome(mode)}
                    >
                      {mode}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutPlan(null)}>
              Cancel
            </Button>
            {checkoutPlan && (
              <Button onClick={handleConfirmCheckout} disabled={isSubmitting}>
                {isSubmitting ? "Processing..." : "Confirm (Test Mode)"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
