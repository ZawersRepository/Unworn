"use client";

/**
 * M9 — Subscription & Access Management API contracts and temporary dev provider.
 *
 * Aligns with SRS v6 (M9 FE-1 to FE-4, BR-33 to BR-39).
 * Subscriptions are strictly separate from tokens and never buy, sell, or convert tokens.
 *
 * Replace the demo provider functions below with real `fetch("/api/subscriptions/...")`
 * calls once the backend M9 router and tables are implemented.
 */

export type SubscriptionAccessStatus =
  | "trial"
  | "active"
  | "grace"
  | "cancelled"
  | "expired"
  | "complimentary";

export type PaymentOutcome = "succeeded" | "declined" | "pending";

export interface SubscriptionPlan {
  id: string;
  code: "monthly" | "semester";
  name: string;
  length_days: number;
  price_pkr: number;
  description: string;
  is_active: boolean;
  highlighted?: boolean;
}

export interface PaymentMethodSummary {
  brand: string;
  last4: string;
}

export interface PaymentAttempt {
  id: string;
  plan_id: string;
  plan_name: string;
  amount_pkr: number;
  status: PaymentOutcome;
  mode: "test";
  receipt_code: string;
  created_at: string;
}

export interface SubscriptionState {
  status: SubscriptionAccessStatus;
  has_access: boolean;
  plan_id: string | null;
  plan_name: string | null;
  trial_used: boolean;
  period_start: string | null;
  period_end: string | null;
  next_renewal_at: string | null;
  next_renewal_amount_pkr: number | null;
  cancel_at_period_end: boolean;
  grace_ends_at: string | null;
  payment_method: PaymentMethodSummary | null;
  payments: PaymentAttempt[];
  /** Indicates data is served from the isolated client-side demo provider. */
  is_demo_data: boolean;
}

export interface SubscribePayload {
  plan_id: string;
  simulate_outcome?: "succeeded" | "declined" | "unavailable";
}

export const PAID_ACTIONS = [
  "Publishing a new listing",
  "Making a swap offer",
  "Placing or raising a token bid",
  "Buying a Mall item",
  "Saving a search with email alerts",
] as const;

export const FREE_ACTIONS = [
  "Browsing and searching listings",
  "Hand-ins at the Unworn Mall desk",
  "Chatting with other members",
  "Managing your wallet and ratings",
  "Completing exchanges already open",
] as const;

export const DEMO_PLANS: SubscriptionPlan[] = [
  {
    id: "plan-monthly",
    code: "monthly",
    name: "Monthly",
    length_days: 30,
    price_pkr: 350,
    description: "Flexible 30-day access for active campus swappers and bidders.",
    is_active: true,
  },
  {
    id: "plan-semester",
    code: "semester",
    name: "Semester",
    length_days: 120,
    price_pkr: 1100,
    description: "Best value for a full 4-month semester at a lower monthly rate.",
    is_active: true,
    highlighted: true,
  },
];

function addDays(base: Date, days: number): string {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

export function createInitialDemoSubscription(): SubscriptionState {
  const now = new Date();
  return {
    status: "trial",
    has_access: true,
    plan_id: null,
    plan_name: null,
    trial_used: true,
    period_start: now.toISOString(),
    period_end: addDays(now, 14),
    next_renewal_at: null,
    next_renewal_amount_pkr: null,
    cancel_at_period_end: false,
    grace_ends_at: null,
    payment_method: null,
    payments: [],
    is_demo_data: true,
  };
}

/**
 * Isolated demo subscription mutations (non-persistent).
 * Expected future backend endpoints:
 *   GET  /subscriptions/plans
 *   GET  /subscriptions/me
 *   POST /subscriptions/subscribe
 *   POST /subscriptions/cancel
 *   POST /subscriptions/resume
 *   POST /subscriptions/change-plan
 */
export const subscriptionDemoProvider = {
  async listPlans(): Promise<SubscriptionPlan[]> {
    return DEMO_PLANS.filter((p) => p.is_active);
  },

  async subscribe(
    current: SubscriptionState,
    payload: SubscribePayload
  ): Promise<{ state: SubscriptionState; payment: PaymentAttempt }> {
    const plan = DEMO_PLANS.find((p) => p.id === payload.plan_id);
    if (!plan) {
      throw new Error("Selected plan was not found.");
    }
    if (payload.simulate_outcome === "unavailable") {
      throw new Error(
        "The test-mode payment service is temporarily unavailable. Existing access is unchanged."
      );
    }

    const now = new Date();
    const attempt: PaymentAttempt = {
      id: `pay_${now.getTime()}`,
      plan_id: plan.id,
      plan_name: plan.name,
      amount_pkr: plan.price_pkr,
      status: payload.simulate_outcome === "declined" ? "declined" : "succeeded",
      mode: "test",
      receipt_code: `TST-${String(now.getTime()).slice(-6)}`,
      created_at: now.toISOString(),
    };

    if (attempt.status === "declined") {
      return {
        state: {
          ...current,
          payments: [attempt, ...current.payments],
        },
        payment: attempt,
      };
    }

    const baseDate =
      current.status === "trial" && current.period_end
        ? new Date(current.period_end)
        : now;
    const periodEnd = addDays(baseDate, plan.length_days);

    return {
      state: {
        ...current,
        status: "active",
        has_access: true,
        plan_id: plan.id,
        plan_name: plan.name,
        period_start: baseDate.toISOString(),
        period_end: periodEnd,
        next_renewal_at: periodEnd,
        next_renewal_amount_pkr: plan.price_pkr,
        cancel_at_period_end: false,
        grace_ends_at: null,
        payment_method: { brand: "Test Card", last4: "4242" },
        payments: [attempt, ...current.payments],
      },
      payment: attempt,
    };
  },

  async cancelRenewal(current: SubscriptionState): Promise<SubscriptionState> {
    return {
      ...current,
      status: "cancelled",
      has_access: true,
      cancel_at_period_end: true,
      next_renewal_at: null,
      next_renewal_amount_pkr: null,
    };
  },

  async resumeRenewal(current: SubscriptionState): Promise<SubscriptionState> {
    const plan = DEMO_PLANS.find((p) => p.id === current.plan_id);
    return {
      ...current,
      status: "active",
      has_access: true,
      cancel_at_period_end: false,
      next_renewal_at: current.period_end,
      next_renewal_amount_pkr: plan?.price_pkr ?? null,
    };
  },
};
