"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  appEntryActionButtonBaseClass,
  appEntryPrimaryButtonClass,
  appEntrySecondaryButtonClass,
} from "@/components/UI/classTokens";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackCheckoutCompleted } from "@/lib/analytics";

export default function SuccessPage() {
  const t = useTranslations("checkout");
  const router = useRouter();
  const searchParams = useSearchParams();
  const status = (searchParams.get("status") || "").toLowerCase();

  const qs = useMemo(() => searchParams.toString(), [searchParams]);

  const isFailure =
    status === "failed" || status === "cancelled" || status === "canceled";

  useEffect(() => {
    if (isFailure) {
      router.replace(`/pricing/failure${qs ? `?${qs}` : ""}`);
    }
  }, [isFailure, qs, router]);

  useEffect(() => {
    if (!isFailure) trackCheckoutCompleted(status);
  }, [isFailure, status]);

  if (isFailure) {
    return null;
  }

  const isProcessing =
    status === "pending" ||
    status === "processing" ||
    status === "requires_payment_method" ||
    status === "requires_action" ||
    status === "";

  const title = isProcessing ? t("success.processingTitle") : t("success.title");
  // Plan-neutral: this page is reached from Couple and Crowd checkouts, so naming a tier
  // here would be wrong for most buyers ("Premium" is a deprecated tier nobody can buy).
  const message = isProcessing ? t("success.processingMessage") : t("success.message");

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-2xl border border-white/10 bg-black/30 p-8 text-center">
        <h1 className="text-3xl font-semibold text-white">{title}</h1>
        <p className="mt-3 text-white/70">{message}</p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link
            href="/stream"
            className={`${appEntryActionButtonBaseClass} ${appEntryPrimaryButtonClass}`}
          >
            {t("success.goToStreaming")}
          </Link>
          <Link
            href="/"
            className={`${appEntryActionButtonBaseClass} ${appEntrySecondaryButtonClass}`}
          >
            {t("backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}