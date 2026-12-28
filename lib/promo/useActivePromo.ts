"use client";

import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "@/lib/store";
import { useGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import { getActivePromo, getPromoDaysLeft, isPromoAudience, type Promo } from "./promos";

const TICK_MS = 60 * 1000;

/**
 * Development only: `?promo_now=2026-12-27T10:00:00Z` pretends it is that moment, to check
 * the Christmas → New Year switch and the expiry without changing the clock.
 */
export function readNow(): number {
  if (process.env.NODE_ENV !== "production") {
    const override = new URLSearchParams(window.location.search).get("promo_now");
    const parsed = override ? Date.parse(override) : NaN;
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

/**
 * The live campaign for the current viewer, or null when there is none or the viewer is not
 * in its audience (see `isPromoAudience`). Re-checked every minute, so an open page drops the
 * banner when the code expires.
 *
 * Returns null until the clock and the subscription are known, so a yearly subscriber never
 * sees the banner flash in and out.
 */
export function useActivePromo(): { promo: Promo; daysLeft: number } | null {
  const [now, setNow] = useState<number | null>(null);
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const isGuest = !!user?.isGuestUser;
  const skipSubscription = !isAuthenticated || isGuest;

  const { data: subscriptionData, isLoading } = useGetMySubscriptionQuery(undefined, {
    skip: skipSubscription,
  });

  useEffect(() => {
    setNow(readNow());
    const id = window.setInterval(() => setNow(readNow()), TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  if (now === null) return null;
  if (!skipSubscription && isLoading) return null;
  if (!skipSubscription && !isPromoAudience(subscriptionData?.data)) return null;

  const promo = getActivePromo(now);
  return promo ? { promo, daysLeft: getPromoDaysLeft(promo, now) } : null;
}
