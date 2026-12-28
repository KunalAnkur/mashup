"use client";

import Link from "next/link";
import { LuHeart } from "react-icons/lu";

import { useOurSpaceNav } from "@/components/OurSpace/useOurSpaceNav";
import {
  twoHomesArtClass,
  twoHomesButtonClass,
  twoHomesCardClass,
  twoHomesCopyClass,
} from "@/components/UI/classTokens";
import { homeArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";

/** The way into Our space, at the end of Home. Not for people who already have theirs. */
export function TwoHomesCard() {
  const t = useTranslations("home");
  const { shown, linked } = useOurSpaceNav();
  if (!shown || linked) return null;

  return (
    <Link href="/our-space" className={twoHomesCardClass}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={homeArt.twoHomes} alt="" loading="lazy" decoding="async" className={twoHomesArtClass} />
      <span className={twoHomesCopyClass}>
        <strong className="text-[30px] font-bold leading-[1.15] max-[760px]:text-[21px]">{t("twoTitle")}</strong>
        <span className="mt-2.5 text-balance text-[16.5px] leading-[1.45] text-[#dcd3dc] max-[760px]:hidden">{t("twoText")}</span>
        <span className={twoHomesButtonClass}>
          <LuHeart className="text-[18px]" aria-hidden="true" />
          {t("twoCta")}
        </span>
      </span>
    </Link>
  );
}
