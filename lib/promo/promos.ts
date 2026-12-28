import {
  BillingCycle,
  SubscriptionTier,
  type UserSubscription,
} from "@/types/subscriptionTypes";
import { hasActivePaidSubscription } from "@/utils/subscription";

/**
 * Time-boxed discount campaigns shown inside the app (home top, guest sign-in modal, room
 * panel). The same codes go out by email; both use the pricing link
 * `/pricing?plan=<slug>&code=<CODE>`, which hands the code to Dodo checkout.
 *
 * Each entry must match its Dodo discount (code, product, expiry) — Dodo is what actually
 * applies the price. Dodo shows expiry in the dashboard timezone (UTC unless changed), so
 * `endsAt` is in UTC. Campaigns must not overlap; the first live one wins.
 * To run a new campaign: create the code in Dodo, then add one line here and one in the website's
 * own list (spotlight/src/lib/promo.ts).
 */
export type PromoTheme = "christmas" | "newyear";

export type Promo = {
  code: string;
  planSlug: string;
  percent: number;
  theme: PromoTheme;
  /** ISO 8601, UTC. Shown from this moment. */
  startsAt: string;
  /** ISO 8601, UTC. Hidden from this moment (same as the Dodo expiry). */
  endsAt: string;
};

export const PROMOS: readonly Promo[] = [
  {
    code: "CHRISTMAS25",
    planSlug: "couple-yearly",
    percent: 25,
    theme: "christmas",
    startsAt: "2026-11-28T00:00:00Z",
    endsAt: "2026-12-26T23:59:00Z",
  },
  {
    code: "NEWYEAR25",
    planSlug: "couple-yearly",
    percent: 25,
    theme: "newyear",
    startsAt: "2026-12-27T00:00:00Z",
    endsAt: "2027-01-02T23:59:00Z",
  },
];

export type PromoPlacement = "home" | "signin" | "room";

const DAY_MS = 24 * 60 * 60 * 1000;

export function getActivePromo(now: number, promos: readonly Promo[] = PROMOS): Promo | null {
  return (
    promos.find(
      (p) => Date.parse(p.startsAt) <= now && now < Date.parse(p.endsAt),
    ) ?? null
  );
}

/** Whole days left, rounded up: 1 means this is the last day. */
export function getPromoDaysLeft(promo: Promo, now: number): number {
  return Math.max(1, Math.ceil((Date.parse(promo.endsAt) - now) / DAY_MS));
}

/**
 * Who the offer is for: anyone without an active paid plan (signed-out visitors, guests, Free)
 * and Couple monthly subscribers. Yearly subscribers already have the plan; Crowd subscribers
 * would be moving to a smaller plan.
 */
export function isPromoAudience(subscription?: UserSubscription | null): boolean {
  if (!subscription || !hasActivePaidSubscription(subscription)) return true;
  if (subscription.tier === SubscriptionTier.CROWD) return false;
  return subscription.plan?.billing_cycle === BillingCycle.MONTHLY;
}

/** The pricing link that opens checkout with the code applied, tagged by where it was clicked. */
export function getPromoHref(promo: Promo, placement: PromoPlacement): string {
  const params = new URLSearchParams({
    plan: promo.planSlug,
    code: promo.code,
    utm_source: "app",
    utm_medium: "banner",
    utm_campaign: `${promo.code.toLowerCase()}-${placement}`,
  });
  return `/pricing?${params.toString()}`;
}
