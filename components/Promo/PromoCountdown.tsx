"use client";

import { useEffect, useState } from "react";

import { useTranslations } from "@/i18n/I18nProvider";
import { promoClockClass, promoClockLabelClass, promoClockUnitClass } from "@/components/UI/classTokens";
import { readNow } from "@/lib/promo/useActivePromo";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Time left until `endsAt`, second by second. Apart from the banner so that only these numbers
 * draw again each second. Hidden from screen readers: the banner says the days left in words.
 */
export default function PromoCountdown({ endsAt }: { endsAt: string }) {
  const t = useTranslations("promo");
  const [left, setLeft] = useState(() => Date.parse(endsAt) - readNow());

  useEffect(() => {
    // Measured from the clock each time: a tab in the background skips ticks.
    const startedAt = Date.now();
    const leftAtStart = Date.parse(endsAt) - readNow();
    const id = window.setInterval(() => setLeft(leftAtStart - (Date.now() - startedAt)), SECOND);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const time = Math.max(0, left);
  const two = (value: number) => String(Math.floor(value)).padStart(2, "0");
  const units = [
    { label: t("unitDays"), value: String(Math.floor(time / DAY)) },
    { label: t("unitHours"), value: two((time % DAY) / HOUR) },
    { label: t("unitMinutes"), value: two((time % HOUR) / MINUTE) },
    { label: t("unitSeconds"), value: two((time % MINUTE) / SECOND) },
  ];

  return (
    <span aria-hidden className={promoClockClass}>
      {units.map(({ label, value }) => (
        <span key={label} className={promoClockUnitClass}>
          {value}
          <span className={promoClockLabelClass}>{label}</span>
        </span>
      ))}
    </span>
  );
}
