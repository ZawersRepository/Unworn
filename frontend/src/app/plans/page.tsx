"use client";

import * as React from "react";
import { Check, CreditCard, ShieldCheck, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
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

interface Plan {
  id: string;
  name: string;
  pricePkr: number;
  interval: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Campus Free",
    pricePkr: 0,
    interval: "forever",
    description: "Browse listings, hand in items at the Mall, and trade with tokens.",
    features: [
      "Browse & search all campus listings",
      "Up to 3 active listings at a time",
      "Unworn Mall hand-in & token purchases",
      "Standard swap offers & token bidding",
    ],
  },
  {
    id: "plus",
    name: "Unworn Plus",
    pricePkr: 350,
    interval: "month",
    description: "For frequent swappers who want saved search alerts and higher limits.",
    features: [
      "14-day free trial for new students",
      "Unlimited active listings",
      "Saved searches with instant alerts",
      "Priority Mall desk time slot booking",
      "Detailed sustainability & impact milestones",
    ],
    highlighted: true,
  },
];

export default function PlansPage() {
  const { toast } = useToast();
  const [currentPlanId, setCurrentPlanId] = React.useState<string>("free");
  const [trialUsed, setTrialUsed] = React.useState(false);
  const [autoRenew, setAutoRenew] = React.useState(true);
  const [checkoutPlan, setCheckoutPlan] = React.useState<Plan | null>(null);

  function handleSubscribe(plan: Plan) {
    setCurrentPlanId(plan.id);
    if (plan.id === "plus" && !trialUsed) {
      setTrialUsed(true);
    }
    setAutoRenew(true);
    setCheckoutPlan(null);
    toast({
      title: "Subscription updated (Test Mode)",
      description: `You are now on ${plan.name}. No real payment was charged.`,
    });
  }

  function handleCancelSubscription() {
    setAutoRenew(false);
    toast({
      title: "Auto-renewal cancelled",
      description: "Your Unworn Plus access remains active until the end of the billing period.",
    });
  }

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6">
      <PageHeader
        title="Plans & Subscription"
        description="Manage your Unworn access tier, free trial, and billing preferences."
        actions={
          <StatusBadge
            status={currentPlanId === "plus" ? "active" : "pending"}
            label={currentPlanId === "plus" ? "Unworn Plus Active" : "Campus Free"}
          />
        }
      />

      <div className="mt-6 rounded-[12px] border border-line bg-paper p-4 text-sm text-muted">
        <span className="font-medium text-ink">Test Mode Notice:</span> Payments run in simulated test mode per SRS M9 FE-2. No real card or bank charge is made.
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {PLANS.map((plan) => {
          const isCurrent = currentPlanId === plan.id;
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
                <h2 className="font-heading text-xl font-semibold text-ink">{plan.name}</h2>
                {plan.highlighted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Popular
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-heading text-3xl font-bold text-ink">
                  {plan.pricePkr === 0 ? "Free" : `PKR ${plan.pricePkr}`}
                </span>
                {plan.pricePkr > 0 && (
                  <span className="text-sm text-muted">/ {plan.interval}</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>

              <ul className="mt-5 space-y-2.5 text-sm text-ink">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-6">
                {isCurrent ? (
                  <div className="space-y-2">
                    <Button disabled variant="outline" className="w-full">
                      Current Plan
                    </Button>
                    {plan.id === "plus" && autoRenew && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-muted hover:text-destructive"
                        onClick={handleCancelSubscription}
                      >
                        Cancel Auto-Renewal
                      </Button>
                    )}
                    {plan.id === "plus" && !autoRenew && (
                      <p className="text-center text-xs text-muted">
                        Auto-renewal is off. Reverts to Campus Free at period end.
                      </p>
                    )}
                  </div>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.highlighted ? "default" : "outline"}
                    onClick={() => setCheckoutPlan(plan)}
                  >
                    {plan.id === "plus" && !trialUsed
                      ? "Start 14-Day Free Trial"
                      : `Switch to ${plan.name}`}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!checkoutPlan} onOpenChange={(open) => !open && setCheckoutPlan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Subscription (Test Mode)</DialogTitle>
            <DialogDescription>
              Simulated payment gateway for {checkoutPlan?.name}.
            </DialogDescription>
          </DialogHeader>
          {checkoutPlan && (
            <div className="space-y-3 rounded-[10px] border border-line bg-paper p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted">Plan</span>
                <span className="font-medium text-ink">{checkoutPlan.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Amount Due Today</span>
                <span className="font-medium text-ink">
                  {checkoutPlan.id === "plus" && !trialUsed
                    ? "PKR 0 (14-day free trial)"
                    : `PKR ${checkoutPlan.pricePkr}`}
                </span>
              </div>
              <div className="flex items-center gap-2 pt-1 text-xs text-muted">
                <CreditCard className="h-4 w-4" />
                <span>Test Card •••• 4242</span>
                <ShieldCheck className="ml-auto h-4 w-4 text-primary" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutPlan(null)}>
              Cancel
            </Button>
            {checkoutPlan && (
              <Button onClick={() => handleSubscribe(checkoutPlan)}>
                Confirm & Activate
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
