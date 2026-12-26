"use client";

import Link from "next/link";
import { appEntryActionButtonBaseClass, appEntrySecondaryButtonClass } from "@/components/UI/classTokens";
import { useTranslations } from "@/i18n/I18nProvider";

export default function CancelPage() {
  const t = useTranslations("checkout");

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-2xl border border-white/10 bg-black/30 p-8 text-center">
        <h1 className="text-3xl font-semibold text-white">{t("cancel.title")}</h1>
        <p className="mt-3 text-white/70">{t("cancel.message")}</p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link href="/pricing" className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass}`}>
            {t("cancel.backToPricing")}
          </Link>
        </div>
      </div>
    </div>
  );
}