"use client";

import Link from "next/link";
import { useTranslations } from "@/i18n/I18nProvider";
import { getPromoHref, type PromoTheme } from "@/lib/promo/promos";
import { useActivePromo } from "@/lib/promo/useActivePromo";
import PromoCountdown from "./PromoCountdown";
import {
  promoBarClass,
  promoBarCopyClass,
  promoBarCtaClass,
  promoBarOfferClass,
  promoInlineClass,
  promoLightsClass,
  promoPillClass,
  promoPillCtaClass,
} from "@/components/UI/classTokens";

const THEME_EMOJI: Record<PromoTheme, string> = {
  christmas: "🎄",
  newyear: "🎆",
};

type PromoBannerProps = {
  /**
   * - `bar`: one line across the very top of Home and Games; all of it is the link.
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
    <Link href={getPromoHref(promo, "home")} data-promo-bar className={`${promoBarClass} ${className}`}>
      <Lights className="start-0 rtl:-scale-x-100" />
      <Lights className="end-0 -scale-x-100 rtl:scale-x-100" />
      <span className={promoBarCopyClass}>
        <span className={promoBarOfferClass}>
          <span className="me-2.5 font-semibold text-[#ffc9dc] max-[900px]:hidden">{label}</span>
          {offer}
        </span>
        <span className="sr-only">{timeLeft}</span>
        <PromoCountdown endsAt={promo.endsAt} />
      </span>
      <span className={promoBarCtaClass}>{t("cta")}</span>
    </Link>
  );
}

/** Where the bulbs hang along the wire, and how bright each one is. */
const BULBS = [
  [22, 17, 1],
  [66, 28, 0.7],
  [112, 31, 1],
  [158, 25, 0.6],
  [204, 12, 0.85],
] as const;

function Lights({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 260 54" className={`${promoLightsClass} ${className}`}>
      <path d="M-6 4 Q110 52 236 -4" fill="none" stroke="#d9849f" strokeOpacity="0.45" strokeWidth="1.2" />
      {BULBS.map(([x, y, glow]) => (
        <g key={x} opacity={glow}>
          <circle cx={x} cy={y + 3} r="11" fill="#ffb65c" opacity="0.16" />
          <circle cx={x} cy={y + 3} r="6" fill="#ffb65c" opacity="0.3" />
          <circle cx={x} cy={y + 3} r="3.2" fill="#ffe3b3" />
        </g>
      ))}
    </svg>
  );
}
