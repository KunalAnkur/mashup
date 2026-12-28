"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { LuHeart, LuSparkles } from "react-icons/lu";
import type { RootState } from "@/lib/store";
import { useGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import { setSubscription } from "@/lib/store/slices/subscriptionSlice";
import { getPromoHref } from "@/lib/promo/promos";
import { useActivePromo } from "@/lib/promo/useActivePromo";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { BillingCycle, SubscriptionStatus } from "@/types/subscriptionTypes";
import { formatPlanDate, getTierDisplayName, hasActivePaidSubscription } from "@/utils/subscription";
import {
  appPulseSurfaceClass,
  profileManageButtonClass,
  profilePlanCardClass,
  profileUpgradeButtonClass,
} from "@/components/UI/classTokens";

/** The plan in one look: its name, the one thing to know about it, and one button. */
export default function PlanCard() {
  const dispatch = useDispatch();
  const locale = useLocale();
  const t = useTranslations("panel.settings");
  const tPlan = useTranslations("subscription");
  const tPricing = useTranslations("pricing");
  const tSidebar = useTranslations("sidebar");
  const tCommon = useTranslations("common");
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const stored = useSelector((state: RootState) => state.subscription.subscription);
  const promo = useActivePromo();
  const { data, isLoading } = useGetMySubscriptionQuery(undefined, {
    skip: !isAuthenticated || !!user?.isGuestUser,
  });

  useEffect(() => {
    if (data?.data) dispatch(setSubscription(data.data));
  }, [data, dispatch]);

  const subscription = data?.data ?? stored;
  // Never show "Free plan" to someone who pays while their plan is still on its way.
  if (isLoading && !subscription) {
    return <div className={`${profilePlanCardClass} ${appPulseSurfaceClass} h-[188px]`} />;
  }

  const isPaid = hasActivePaidSubscription(subscription);
  const isOnHold = subscription?.status === SubscriptionStatus.ON_HOLD;
  const plan = subscription?.plan;
  const date = formatPlanDate(subscription?.end_date, locale);
  const minutes = plan?.features?.max_watch_minutes_per_day;

  let name = t("freePlan");
  let note: string | null =
    minutes && minutes > 0 ? tPlan("features.watchLimitDaily", { minutes }) : tPlan("freePlanHint");
  if (isOnHold) {
    note = tPlan("onHoldNotice", { plan: getTierDisplayName(subscription?.on_hold_plan?.tier) });
  } else if (isPaid) {
    name = getTierDisplayName(subscription?.tier);
    if (plan?.billing_cycle === BillingCycle.YEARLY) name += ` · ${tPricing("billingToggle.yearly")}`;
    note = !date
      ? null
      : tPlan(subscription?.status === SubscriptionStatus.CANCELLED ? "cancelsOn" : "renewsOn", { date });
  }

  const Icon = isPaid ? LuHeart : LuSparkles;
  return (
    <div className={profilePlanCardClass}>
      <p className="flex items-center gap-3 text-[22px] font-bold leading-tight text-dashText min-[761px]:text-[24px]">
        <Icon aria-hidden="true" size={24} className="shrink-0 text-pink-300" />
        {name}
      </p>
      {note ? <p className="mt-2 text-[16px] leading-snug text-[#dccfd7]">{note}</p> : null}
      <div className="mt-[18px] min-[761px]:mt-[22px]">
        {isOnHold ? (
          <Link href="/subscription" className={profileManageButtonClass}>
            {tPlan("updatePaymentMethod")}
          </Link>
        ) : isPaid ? (
          <Link href="/subscription" className={profileManageButtonClass}>
            {t("managePlan")}
          </Link>
        ) : (
          <Link
            href={promo ? getPromoHref(promo.promo, "home") : "/pricing"}
            className={profileUpgradeButtonClass}
          >
            {promo ? tSidebar("upgradeOffer", { percent: promo.promo.percent }) : tCommon("upgradePlan")}
          </Link>
        )}
      </div>
    </div>
  );
}
