"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LuArrowRight, LuCheck, LuHeart, LuShieldCheck, LuSparkles, LuUsers } from "react-icons/lu";
import { EntryPageHeader } from "@/components/UI";
import StartPremiumCheckoutButton from "@/components/Billing/StartPremiumCheckoutButton";
import PlanChangeConfirmModal from "@/components/Billing/PlanChangeConfirmModal";
import { useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import { useGetSubscriptionPlansQuery } from "@/lib/store/api/subscriptionPlanApi";
import { useGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import { formatPlanPrice, hasActivePaidSubscription } from "@/utils/subscription";
import { SubscriptionStatus, SubscriptionTier } from "@/types/subscriptionTypes";
import {
  appEntryActionButtonBaseClass,
  appEntryPageContentWrapClass,
  appEntryPageFixedHeaderOffsetClass,
  appEntryPageInsetClass,
  appEntryPageShellClass,
  appEntrySecondaryButtonClass,
  appFlexibleViewportPageClass,
  appPulseSurfaceClass,
  appScrollbarHideClass,
  pricingFeaturedCardSurfaceClass,
  pricingPaidBadgeSurfaceClass,
  pricingPaidCardSurfaceClass,
  pricingPaidIconSurfaceClass,
  pricingSavingsBadgeClass,
} from "@/components/UI/classTokens";

type BillingCycle = "monthly" | "yearly";

const pricingGridClassName = "grid gap-4 lg:grid-cols-3";
// flex column so the CTA can be pushed to the bottom: Free has fewer features than the paid
// plans, and without this its button stops mid-card while the others sit at the base.
const pricingCardClassName =
  "relative flex flex-col overflow-hidden rounded-[2rem] px-5 py-5 sm:px-6 sm:py-6";
const pricingBadgeClassName =
  "inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em]";
const pricingIconWrapClassName =
  "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[1.1rem]";
const pricingValueRowClassName = "mt-6 flex items-end gap-2.5";
const pricingValueClassName =
  "font-parkinsans text-[2.35rem] font-semibold leading-none tracking-[-0.05em] text-white md:text-[2.7rem]";
const pricingValueMetaClassName = "pb-1 text-[13px] text-white/40";
const pricingCompareAtClass =
  "pb-1 font-parkinsans text-[1.6rem] font-semibold leading-none tracking-[-0.04em] text-white/30 line-through md:text-[1.85rem]";
const pricingBilledRowClass = "mt-1.5 flex flex-wrap items-center gap-2";
const pricingBilledNoteClass = "text-[12px] leading-tight text-white/40";
const pricingPopularBadgeClass =
  "inline-flex items-center rounded-full bg-gradient-to-r from-rose-500/20 via-pink-500/20 to-fuchsia-500/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-pink-200 ring-1 ring-pink-400/25";
const pricingDescriptionClassName =
  "mt-3 max-w-[30rem] text-[13px] leading-6 text-white/60 md:text-sm md:leading-6";
const pricingFeaturesClassName = "mt-6 space-y-2.5";
const pricingFeatureItemClassName =
  "flex items-start gap-3 text-[13px] leading-5 text-white/70 md:text-sm md:leading-6";
// The one line that is the reason to buy this plan: first, brighter and bolder.
const pricingFeatureHighlightClassName = "font-semibold text-white";
const pricingFeatureIconClassName =
  "mt-0.5 flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-white/80";
const pricingFeatureHighlightIconClassName =
  "mt-0.5 flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-fuchsia-500 text-white";
// mt-auto pins the CTA to the card bottom regardless of how many features are listed.
const pricingCtaWrapClassName = "mt-auto pt-6";
const pricingCtaClassName =
  "!h-11 w-full !rounded-[1.15rem] text-sm font-parkinsans";

// ring-white/10, not /8: an off-scale opacity compiled to nothing and left `ring-1` on
// Tailwind's default blue, which made Free the most outlined card on the page.
const freeCardClassName =
  "bg-white/[0.024] ring-1 ring-white/10 shadow-[0_22px_54px_rgba(0,0,0,0.18)]";
const freeIconClassName = "bg-white/[0.06] text-white/80";
const freeBadgeClassName = "bg-white/[0.05] text-white/70";

const billingToggleShellClassName =
  "mx-auto inline-flex items-center gap-1 rounded-full bg-white/[0.04] p-1";
const billingToggleButtonClassName =
  "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200";
const billingToggleActiveClassName =
  "bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 text-white";
const pricingSavingsOnActiveToggleClass =
  "inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold leading-4 text-white";
const billingToggleInactiveClassName = "text-white/55 hover:text-white/80";

const skeletonCardClassName = `${pricingCardClassName} ${appPulseSurfaceClass} h-[420px]`;

export default function PricingPage() {
  const t = useTranslations("pricing");
  // Yearly first: it is the better value and the plan we want chosen, so it should be the
  // state people land on rather than one they have to discover.
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("yearly");
  const { data: catalogPlans, isLoading, isError } = useGetSubscriptionPlansQuery();
  // The page is readable signed out, and asking for "my subscription" without a token
  // only earns a 401.
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const isAuthLoading = useSelector((state: RootState) => state.auth.loading);
  const { data: mySubscription, isLoading: isSubscriptionLoading } = useGetMySubscriptionQuery(
    undefined,
    { skip: !isAuthenticated },
  );
  const [changeTarget, setChangeTarget] = useState<{ slug: string; name: string } | null>(null);

  const subscription = mySubscription?.data;
  const isOnPaidPlan = hasActivePaidSubscription(subscription);
  // Their last renewal was declined and the plan is on hold. A fresh checkout here would
  // start a second subscription while the first is still being retried, so the paid cards
  // point at the fix instead.
  const isOnHold = subscription?.status === SubscriptionStatus.ON_HOLD;
  const currentPlanSlug = subscription?.plan?.slug;

  const freePlan = catalogPlans?.find((p) => p.tier === SubscriptionTier.FREE);
  const couplePlan = catalogPlans?.find(
    (p) => p.tier === SubscriptionTier.COUPLE && p.billing_cycle === billingCycle,
  );
  const crowdPlan = catalogPlans?.find(
    (p) => p.tier === SubscriptionTier.CROWD && p.billing_cycle === billingCycle,
  );

  /**
   * `?plan=<slug>` — the visitor already chose. The landing page's pricing cards link here
   * with the plan they were showing, and making that visitor find the same card and press
   * the same button again is a second decision nobody asked them to make. So the page
   * switches to that plan's billing cycle and presses its button for them: a sign-in prompt
   * if they are signed out, checkout if they are not.
   *
   * Read from the address bar once, on mount. It is not live state — it is an instruction
   * that is carried out and then discarded.
   */
  const router = useRouter();
  const [requestedPlanSlug, setRequestedPlanSlug] = useState<string | null>(null);
  // `&code=<CODE>` rides along from a campaign email (`?plan=couple-yearly&code=NEWYEAR25`):
  // the checkout for that plan opens with the code already applied. Unlike `plan` it stays in
  // the address bar, so someone who backs out of Dodo and presses the button again keeps it.
  const [promo, setPromo] = useState<{ planSlug: string; code: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("plan");
    if (slug) setRequestedPlanSlug(slug);
    const code = params.get("code");
    if (slug && code && /^[A-Za-z0-9_-]{3,40}$/.test(code)) {
      setPromo({ planSlug: slug, code: code.toUpperCase() });
    }
  }, []);

  const requestedPlan = requestedPlanSlug
    ? catalogPlans?.find(
        (p) => p.slug === requestedPlanSlug && p.tier !== SubscriptionTier.FREE,
      )
    : undefined;
  const requestedBillingCycle = requestedPlan?.billing_cycle;

  // The cards only show one billing cycle at a time, so show the one that was asked for.
  useEffect(() => {
    if (requestedBillingCycle === "monthly" || requestedBillingCycle === "yearly") {
      setBillingCycle(requestedBillingCycle);
    }
  }, [requestedBillingCycle]);

  // Hold off until it is known who is looking. Someone already on a paid plan gets no
  // checkout button at all (see the CTA branches below), so for them this quietly does
  // nothing — but only once their subscription has actually loaded.
  const autoStartPlanSlug =
    requestedPlan && !isAuthLoading && !(isAuthenticated && isSubscriptionLoading)
      ? requestedPlan.slug
      : null;

  // Drop the parameter as the checkout starts. Left in place, pressing Back on Dodo's page
  // would land here, start the checkout again, and trap them in a loop.
  const handleAutoStart = useCallback(() => {
    setRequestedPlanSlug(null);
    const params = new URLSearchParams(window.location.search);
    params.delete("plan");
    const query = params.toString();
    router.replace(query ? `/pricing?${query}` : "/pricing", { scroll: false });
  }, [router]);

  // The biggest yearly saving, for the toggle — it is what makes switching worth a click.
  const maxYearlySavings = useMemo(() => {
    const yearly = (catalogPlans ?? []).filter(
      (p) => p.billing_cycle === "yearly" && p.tier !== SubscriptionTier.FREE,
    );
    const best = Math.max(0, ...yearly.map((p) => p.savings_percent ?? 0));
    return best > 0 ? best : null;
  }, [catalogPlans]);

  const plans = useMemo(() => {
    if (!freePlan || !couplePlan || !crowdPlan) return [];

    type Feature = { text: string; highlight?: boolean };

    // Every paid plan shows a per-month figure so tiers compare like for like; the yearly
    // one strikes through the monthly rate it undercuts. All values come from guardian.
    const paidPricing = (plan: typeof couplePlan) => ({
      value: formatPlanPrice(plan.monthly_equivalent_price ?? plan.price, plan.currency),
      valueMeta: t("perMonth"),
      compareAtValue:
        plan.compare_at_monthly_price != null
          ? formatPlanPrice(plan.compare_at_monthly_price, plan.currency)
          : null,
      billedNote:
        plan.billing_cycle === "yearly"
          ? t("billedYearly", {
              amount: formatPlanPrice(plan.billed_amount ?? plan.price, plan.currency),
            })
          : null,
      savingsPercent: plan.billing_cycle === "yearly" ? plan.savings_percent ?? null : null,
      isPopular: plan.is_popular === true,
    });

    // People pay at the moment the free daily limit stops their film, so on a plan without
    // one, that is said plainly rather than as "unlimited watch time".
    const watchTime = (plan: typeof couplePlan): string =>
      plan.features.max_watch_minutes_per_day === -1
        ? t("noDailyLimit")
        : t("free.features.dailyLimit", { minutes: plan.features.max_watch_minutes_per_day });

    const coupleFeatures: Feature[] = [
      { text: watchTime(couplePlan), highlight: true },
      { text: t("couple.features.videoCall") },
      { text: t("couple.features.screenShare", { quality: couplePlan.features.screen_share_quality }) },
      { text: t("couple.features.participants", { count: couplePlan.features.max_room_participants }) },
      { text: t("everyGame") },
    ];
    // Room size is what Crowd adds over Couple, so it leads there.
    const crowdFeatures: Feature[] = [
      {
        text: t("crowd.features.participants", { count: crowdPlan.features.max_room_participants }),
        highlight: true,
      },
      { text: watchTime(crowdPlan) },
      { text: t("crowd.features.videoCall") },
      { text: t("crowd.features.screenShare", { quality: crowdPlan.features.screen_share_quality }) },
      { text: t("everyGame") },
    ];

    return [
      {
        id: "free",
        slug: freePlan.slug,
        name: t("free.name"),
        hideName: false,
        value: formatPlanPrice(freePlan.price, freePlan.currency),
        valueMeta: t("free.meta"),
        compareAtValue: null,
        billedNote: null,
        savingsPercent: null,
        isPopular: false,
        description: t("free.description"),
        icon: LuSparkles,
        iconClassName: freeIconClassName,
        badgeClassName: freeBadgeClassName,
        cardClassName: freeCardClassName,
        features: [
          { text: t("free.features.participants", { count: freePlan.features.max_room_participants }) },
          { text: t("free.features.dailyLimit", { minutes: freePlan.features.max_watch_minutes_per_day }) },
          { text: t("free.features.screenShare", { quality: freePlan.features.screen_share_quality }) },
          { text: t("everyGame") },
        ] as Feature[],
        ctaLabel: t("free.cta"),
        isPaid: false as const,
      },
      {
        id: "couple",
        slug: couplePlan.slug,
        name: t("couple.name"),
        hideName: false,
        ...paidPricing(couplePlan),
        description: t("couple.description"),
        icon: LuHeart,
        iconClassName: pricingPaidIconSurfaceClass,
        badgeClassName: pricingPaidBadgeSurfaceClass,
        cardClassName: pricingPaidCardSurfaceClass,
        features: coupleFeatures,
        ctaLabel: t("couple.cta"),
        isPaid: true as const,
      },
      {
        id: "crowd",
        slug: crowdPlan.slug,
        name: t("crowd.name"),
        hideName: false,
        ...paidPricing(crowdPlan),
        description: t("crowd.description"),
        icon: LuUsers,
        iconClassName: pricingPaidIconSurfaceClass,
        badgeClassName: pricingPaidBadgeSurfaceClass,
        cardClassName: pricingPaidCardSurfaceClass,
        features: crowdFeatures,
        ctaLabel: t("crowd.cta"),
        isPaid: true as const,
      },
    ].map((plan) => ({
      ...plan,
      // The recommended plan carries the page: its own surface, and first on a phone, where
      // the cards stack and Free would otherwise fill the whole first screen.
      cardClassName: plan.isPopular
        ? `${pricingFeaturedCardSurfaceClass} order-first lg:order-none`
        : plan.cardClassName,
    }));
  }, [couplePlan, crowdPlan, freePlan, t]);

  return (
    <div className={appFlexibleViewportPageClass}>
      <div className={appEntryPageShellClass}>
        <EntryPageHeader title={t("kicker")} fixed showBrandOnSubpage />

        {/* The page scrolls inside the centred column, not the window, so a visible bar would
            sit beside the cards rather than at the screen edge. Wheel and touch still scroll. */}
        <main
          className={`flex-1 overflow-y-auto overflow-x-hidden ${appScrollbarHideClass} ${appEntryPageFixedHeaderOffsetClass}`}
        >
          <div className={appEntryPageInsetClass}>
            <div className={appEntryPageContentWrapClass}>
              <section className="mx-auto max-w-6xl space-y-6 pb-6 pt-4 md:space-y-7 md:pb-8 md:pt-7">
                <section className="mx-auto max-w-2xl text-center">
                  <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">
                    {t("kicker")}
                  </div>
                  <h1 className="mt-3.5 font-parkinsans text-[2.55rem] font-semibold leading-tight tracking-[-0.04em] text-white md:text-[3rem]">
                    {t("title")}
                  </h1>
                  <p className="mx-auto mt-2.5 max-w-xl text-[13px] leading-6 text-white/60 md:text-[15px] md:leading-7">
                    {t("subtitle")}
                  </p>

                  <div className="mt-5 flex flex-col items-center gap-2">
                    {/* Yearly sits first: it is the default and the option we want chosen,
                        so it reads before the alternative rather than after it. */}
                    <div className={billingToggleShellClassName}>
                      <button
                        type="button"
                        onClick={() => setBillingCycle("yearly")}
                        className={`${billingToggleButtonClassName} ${
                          billingCycle === "yearly"
                            ? billingToggleActiveClassName
                            : billingToggleInactiveClassName
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          {t("billingToggle.yearly")}
                          {maxYearlySavings && (
                            // On the active (pink) button green clashes; white reads cleanly.
                            <span
                              className={
                                billingCycle === "yearly"
                                  ? pricingSavingsOnActiveToggleClass
                                  : pricingSavingsBadgeClass
                              }
                            >
                              {t("saveUpTo", { percent: maxYearlySavings })}
                            </span>
                          )}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingCycle("monthly")}
                        className={`${billingToggleButtonClassName} ${
                          billingCycle === "monthly"
                            ? billingToggleActiveClassName
                            : billingToggleInactiveClassName
                        }`}
                      >
                        {t("billingToggle.monthly")}
                      </button>
                    </div>
                    {/* Say what a yearly plan actually commits you to before checkout, not
                        after (MOVMASH.md D3). */}
                    <span className="text-[11px] leading-relaxed text-white/45">
                      {billingCycle === "yearly"
                        ? t("billingToggle.yearlyTerms")
                        : t("billingToggle.monthlyTerms")}
                    </span>
                  </div>
                </section>

                {isError && (
                  <p className="text-center text-sm text-white/55">{t("loadError")}</p>
                )}

                {isLoading || plans.length === 0 ? (
                  <section className={pricingGridClassName} aria-hidden={!isLoading}>
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={skeletonCardClassName} />
                    ))}
                  </section>
                ) : (
                  <section className={pricingGridClassName}>
                    {plans.map((plan) => {
                      const Icon = plan.icon;

                      return (
                        <article
                          key={plan.id}
                          className={`${pricingCardClassName} ${plan.cardClassName}`}
                        >
                          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/10" />

                          <span
                            className={`${pricingIconWrapClassName} ${plan.iconClassName} absolute right-5 top-5 sm:right-6 sm:top-6`}
                          >
                            <Icon className="h-[18px] w-[18px]" />
                          </span>

                          <div className="flex flex-wrap items-center gap-2">
                            {!plan.hideName && (
                              <span className={`${pricingBadgeClassName} ${plan.badgeClassName}`}>
                                {plan.name}
                              </span>
                            )}
                            {plan.isPopular && (
                              <span className={pricingPopularBadgeClass}>
                                {t("popularBadge")}
                              </span>
                            )}
                          </div>

                          {/* One idea per line: the price on top, what you are actually
                              charged underneath. Stacking the billed note beside the price
                              forced it to wrap and made the block feel crowded. */}
                          <div className={pricingValueRowClassName}>
                            {/* Struck-through monthly rate this plan undercuts — the saving is
                                legible at a glance rather than hidden behind a percentage. */}
                            {plan.compareAtValue && (
                              <span className={pricingCompareAtClass}>{plan.compareAtValue}</span>
                            )}
                            <span className={pricingValueClassName}>{plan.value}</span>
                            <span className={pricingValueMetaClassName}>{plan.valueMeta}</span>
                          </div>
                          {plan.billedNote && (
                            <div className={pricingBilledRowClass}>
                              <p className={pricingBilledNoteClass}>{plan.billedNote}</p>
                              {plan.savingsPercent ? (
                                <span className={pricingSavingsBadgeClass}>
                                  {t("savePercent", { percent: plan.savingsPercent })}
                                </span>
                              ) : null}
                            </div>
                          )}

                          <p className={pricingDescriptionClassName}>{plan.description}</p>

                          <ul className={pricingFeaturesClassName}>
                            {plan.features.map((feature) => (
                              <li
                                key={feature.text}
                                className={`${pricingFeatureItemClassName} ${
                                  feature.highlight ? pricingFeatureHighlightClassName : ""
                                }`}
                              >
                                <span
                                  className={
                                    feature.highlight
                                      ? pricingFeatureHighlightIconClassName
                                      : pricingFeatureIconClassName
                                  }
                                >
                                  <LuCheck className="h-3 w-3" />
                                </span>
                                <span>{feature.text}</span>
                              </li>
                            ))}
                          </ul>

                          <div className={pricingCtaWrapClassName}>
                            {plan.slug === currentPlanSlug ? (
                              <span
                                className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass} ${pricingCtaClassName} !cursor-default opacity-70`}
                              >
                                {t("currentPlanLabel")}
                              </span>
                            ) : isOnHold && plan.isPaid ? (
                              <Link
                                href="/subscription"
                                className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass} ${pricingCtaClassName}`}
                              >
                                <span>{t("fixPaymentLabel")}</span>
                                <LuArrowRight className="text-base rtl:rotate-180" />
                              </Link>
                            ) : isOnPaidPlan && !plan.isPaid ? (
                              // Moving to Free isn't a Dodo plan change (Free has no Dodo
                              // product) — it's a cancellation. Send them to /subscription,
                              // which already has the real cancel flow.
                              <Link
                                href="/subscription"
                                className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass} ${pricingCtaClassName}`}
                              >
                                <span>{t("downgradeToFreeLabel")}</span>
                                <LuArrowRight className="text-base rtl:rotate-180" />
                              </Link>
                            ) : isOnPaidPlan ? (
                              <button
                                type="button"
                                onClick={() => setChangeTarget({ slug: plan.slug, name: plan.name })}
                                className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass} ${pricingCtaClassName}`}
                              >
                                <span>{t("switchPlanLabel")}</span>
                                <LuArrowRight className="text-base rtl:rotate-180" />
                              </button>
                            ) : plan.isPaid ? (
                              <StartPremiumCheckoutButton
                                className={pricingCtaClassName}
                                // One loud button on the page: the recommended plan's.
                                variant={plan.isPopular ? "primary" : "secondary"}
                                label={plan.ctaLabel}
                                planSlug={plan.slug}
                                planName={plan.name}
                                autoStart={plan.slug === autoStartPlanSlug}
                                onAutoStart={handleAutoStart}
                                discountCode={promo?.planSlug === plan.slug ? promo.code : undefined}
                              />
                            ) : (
                              <Link
                                href="/"
                                className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass} ${pricingCtaClassName}`}
                              >
                                <span>{plan.ctaLabel}</span>
                                <LuArrowRight className="text-base rtl:rotate-180" />
                              </Link>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </section>
                )}

                {plans.length > 0 && (
                  <p className="text-center text-[12px] leading-5 text-white/45">
                    {/* Inline, so it stays with the first word when the line wraps on a phone. */}
                    <LuShieldCheck className="me-1.5 inline h-3.5 w-3.5 align-[-3px] text-emerald-300/80" />
                    {t("reassurance")}
                  </p>
                )}
              </section>
            </div>
          </div>
        </main>
      </div>

      <PlanChangeConfirmModal
        open={!!changeTarget}
        onClose={() => setChangeTarget(null)}
        targetPlanSlug={changeTarget?.slug ?? null}
        targetPlanName={changeTarget?.name ?? ""}
      />
    </div>
  );
}
