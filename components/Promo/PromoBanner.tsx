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
  promoRoomClass,
  promoRoomCtaClass,
  promoRoomOfferClass,
  promoRoomTimeClass,
} from "@/components/UI/classTokens";

const THEME_EMOJI: Record<PromoTheme, string> = {
  christmas: "🎄",
  newyear: "🎆",
};

type PromoBannerProps = {
  /**
   * - `bar`: one line across the very top of Home and Games; all of it is the link.
   * - `inline`: inside the guest sign-in modal, text only (the modal's own button is the action).
   * - `room`: room panel, a small strip; opens pricing in a new tab so the movie keeps playing.
   */
  variant: "bar" | "inline" | "room";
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

  if (variant === "room") {
    return (
      <section className={`shrink-0 px-2 pb-2 ${className}`}>
        <a
          href={getPromoHref(promo, "room")}
          target="_blank"
          rel="noopener"
          className={promoRoomClass}
        >
          <RoomLights />
          <span className="min-w-0 flex-1">
            <span className={promoRoomOfferClass}>{offer}</span>
            <span className={promoRoomTimeClass}>{timeLeft}</span>
          </span>
          <span className={promoRoomCtaClass}>{t("cta")}</span>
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

/** The same lights along the top edge of the room strip: how far across (%), how far down (px). */
const ROOM_BULBS = [
  [5, 4.5],
  [18, 8],
  [31, 8],
  [44, 4.5],
  [57, 4.5],
  [70, 8],
  [83, 8],
  [95, 4],
] as const;

/** The wire stretches with the panel; the bulbs are placed on it one by one, so they stay round. */
function RoomLights() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-6 opacity-80">
      <svg viewBox="0 0 340 24" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M-6 0 Q84 14 173 0 Q262 14 352 0" fill="none" stroke="#d9849f" strokeOpacity="0.5" />
      </svg>
      {ROOM_BULBS.map(([left, top]) => (
        <span
          key={left}
          className="absolute h-[3px] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe3b3] shadow-[0_0_0_2.5px_rgba(255,182,92,0.25)]"
          style={{ left: `${left}%`, top }}
        />
      ))}
    </span>
  );
}
