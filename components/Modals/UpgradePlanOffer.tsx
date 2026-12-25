"use client";

import { useState } from "react";
import { LuCheck } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { useGetSubscriptionPlansQuery } from "@/lib/store/api/subscriptionPlanApi";
import { trackUpgradeClicked, type UpgradePromptContext } from "@/lib/analytics";
import { SubscriptionTier, type SubscriptionPlan } from "@/types/subscriptionTypes";
import { formatPlanPrice } from "@/utils/subscription";
import { pictureModalPrimaryButtonClass, planOptionClass } from "@/components/UI/classTokens";

/** Which benefit leads the list: the one that answers what the person just ran into. */
export type UpgradeOfferLead = "watch_time" | "calls" | "games";

/** Opens the price list, or one plan's checkout, in a new tab: the caller is inside a live room. */
export function openPricing(context: UpgradePromptContext, roomId?: string | null, slug?: string) {
  trackUpgradeClicked(context, roomId, slug);
  const href = slug ? `/pricing?plan=${encodeURIComponent(slug)}` : "/pricing";
  window.open(href, "_blank", "noopener,noreferrer");
}

interface UpgradePlanOfferProps {
  /** The benefit list, led by this one. Left out: no list, and the options carry the plan's name. */
  lead?: UpgradeOfferLead;
  /** The main button. Defaults to "Get Couple". */
  actionLabel?: string;
  context: UpgradePromptContext;
  roomId?: string | null;
  /** Called after a plan is opened, so the modal around this can close itself. */
  onChosen?: () => void;
}

/**
 * The Couple plan, priced, with a button that goes straight to its checkout. Yearly is picked
 * already; monthly is one tap away. Couple is the plan for everything this is shown for: calls,
 * games and the daily limit. A full room needs Crowd and sends people to the price list instead.
 *
 * The button opens `/pricing?plan=<slug>`, which starts that plan's checkout (or sign-in) on
 * arrival. Still a new tab: leaving the room would drop the host out of the watch party they are
 * paying to continue.
 */
export default function UpgradePlanOffer({ lead, actionLabel, context, roomId, onChosen }: UpgradePlanOfferProps) {
  const t = useTranslations("room.upgrade");
  const tPricing = useTranslations("pricing");
  const { data: plans } = useGetSubscriptionPlansQuery();
  const [cycle, setCycle] = useState<"yearly" | "monthly">("yearly");

  const couple = plans?.filter((plan) => plan.tier === SubscriptionTier.COUPLE) ?? [];
  const yearly = couple.find((plan) => plan.billing_cycle === "yearly");
  const monthly = couple.find((plan) => plan.billing_cycle === "monthly");
  const chosen = (cycle === "monthly" ? monthly : yearly) ?? yearly ?? monthly;

  const openPlan = () => {
    openPricing(context, roomId, chosen?.slug);
    onChosen?.();
  };

  // Catalog not loaded (or unreachable): no price to show, so fall back to the price list
  // rather than a button that cannot say what it costs.
  if (!chosen) {
    return (
      <button type="button" onClick={openPlan} className={`${pictureModalPrimaryButtonClass} mt-5`}>
        {t("upgradeNow")}
      </button>
    );
  }

  const options = [
    yearly && {
      plan: yearly,
      label: t(lead ? "yearly" : "coupleYearly"),
      saving: yearly.savings_percent ? tPricing("savePercent", { percent: yearly.savings_percent }) : null,
      detail: t("yearlyDetail", {
        amount: formatPlanPrice(yearly.billed_amount ?? yearly.price, yearly.currency),
      }),
      price: formatPlanPrice(yearly.monthly_equivalent_price ?? yearly.price, yearly.currency),
    },
    monthly && {
      plan: monthly,
      label: t(lead ? "monthly" : "coupleMonthly"),
      saving: null,
      detail: t("monthlyDetail"),
      price: formatPlanPrice(monthly.price, monthly.currency),
    },
  ].filter((option) => !!option);

  return (
    <>
      {lead && (
        <ul className="mt-[18px] flex flex-col gap-2 text-[15px] max-md:mt-3.5">
          {benefitsFor(chosen, lead, t).map((benefit) => (
            <li key={benefit} className="flex items-center gap-2.5">
              <LuCheck size={18} className="shrink-0 text-pink-400" aria-hidden="true" />
              {benefit}
            </li>
          ))}
        </ul>
      )}

      <fieldset className="mt-[18px] flex min-w-0 flex-col gap-2 max-md:mt-4">
        <legend className="sr-only">{tPricing("couple.name")}</legend>
        {options.map(({ plan, label, saving, detail, price }) => {
          const checked = plan.slug === chosen.slug;
          return (
            <label key={plan.slug} className={planOptionClass}>
              <input
                type="radio"
                name="room-plan"
                className="sr-only"
                checked={checked}
                onChange={() => setCycle(plan.billing_cycle === "monthly" ? "monthly" : "yearly")}
              />
              <span
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 rounded-full ${checked ? "border-[6px] border-pink-500 bg-white" : "border-2 border-dashTextDim/70"}`}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-snug">
                  {label}
                  {saving && <span className="ms-2 inline-block whitespace-nowrap text-[13px] text-emerald-300">{saving}</span>}
                </span>
                <span className="block text-[13px] leading-snug text-dashTextDim">{detail}</span>
              </span>
              <span className="shrink-0 text-lg font-bold">{price}</span>
            </label>
          );
        })}
      </fieldset>

      <button type="button" onClick={openPlan} className={`${pictureModalPrimaryButtonClass} mt-6 max-md:mt-5`}>
        {actionLabel ?? t("getCouple")}
      </button>
    </>
  );
}

/** Couple's benefits, led by the one that fixes what the person just hit. */
function benefitsFor(plan: SubscriptionPlan, lead: UpgradeOfferLead, t: ReturnType<typeof useTranslations>): string[] {
  const order: UpgradeOfferLead[] = [lead, "calls", "watch_time", "games"];
  return [...new Set(order)]
    // Read from the plan itself, so this can never promise what guardian does not give.
    .filter((key) => key !== "watch_time" || plan.features.max_watch_minutes_per_day === -1)
    .map((key) => t(`benefits.${key}`));
}
