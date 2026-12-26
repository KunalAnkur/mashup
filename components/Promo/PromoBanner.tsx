"use client";

import Link from "next/link";
import { useTranslations } from "@/i18n/I18nProvider";
import { getPromoHref, type PromoTheme } from "@/lib/promo/promos";
import { useActivePromo } from "@/lib/promo/useActivePromo";
import {
  promoBarClass,
  promoBarCtaClass,
  promoCodeChipClass,
  promoInlineClass,
  promoPillClass,
  promoPillCtaClass,
} from "@/components/UI/classTokens";

const THEME_EMOJI: Record<PromoTheme, string> = {
  christmas: "🎄",
  newyear: "🎆",
};

type PromoBannerProps = {
  /**
   * - `bar`: home page top, full-width strip with a button.
   * - `inline`: inside the guest sign-in modal, text only (the modal's own button is the action).
   * - `pill`: room panel, one line; opens pricing in a new tab so the movie keeps playing.
   */
  variant: "bar" | "inline" | "pill";
  className?: string;
};

/**
 * The live discount campaign (lib/promo/promos.ts) for viewers in its audience. Renders
 * nothing otherwise. There is deliberately no close button: it stays until the code expires.
 */
export default function PromoBanner({ variant, className = "" }: PromoBannerProps) {
  const t = useTranslations("promo");
  const active = useActivePromo();
  if (!active) return null;

  const { promo, daysLeft } = active;
  const emoji = THEME_EMOJI[promo.theme];
  const label = t(promo.theme);
  const offer = t("offer", { percent: promo.percent });
  const timeLeft = daysLeft <= 1 ? t("lastDay") : t("daysLeft", { days: daysLeft });

  if (variant === "inline") {
    return (
      <div className={`${promoInlineClass} ${className}`}>
        <span aria-hidden className="text-base leading-5">
          {emoji}
        </span>
        <p>
          <span className="font-semibold text-white">{label}: </span>
          {t("signInHint", { percent: promo.percent, code: promo.code })}
          <span className="text-pink-200/70"> · {timeLeft}</span>
        </p>
      </div>
    );
  }

  if (variant === "pill") {
    return (
      <section className={`shrink-0 px-2 pb-2 ${className}`}>
        <a
          href={getPromoHref(promo, "room")}
          target="_blank"
          rel="noopener"
          className={promoPillClass}
        >
          <span aria-hidden className="text-[13px] leading-none">
            {emoji}
          </span>
          <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-pink-100">
            {offer} · {promo.code} · {timeLeft}
          </span>
          <span className={promoPillCtaClass}>{t("cta")}</span>
        </a>
      </section>
    );
  }

  return (
    <aside aria-label={label} className={`${promoBarClass} ${className}`}>
      <span aria-hidden className="text-2xl leading-none">
        {emoji}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/80">
          {label}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-bold leading-6">
          <span>{offer}</span>
          <span className={promoCodeChipClass}>{promo.code}</span>
          <span className="text-[13px] font-semibold text-white/80">{timeLeft}</span>
        </p>
      </div>
      <Link href={getPromoHref(promo, "home")} className={promoBarCtaClass}>
        {t("cta")}
        <span aria-hidden className="inline-block rtl:rotate-180">
          →
        </span>
      </Link>
    </aside>
  );
}
