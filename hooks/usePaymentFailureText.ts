import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import type { PaymentTransactionSummary } from "@/lib/store/api/billingApi";

/**
 * Why a charge failed, in the reader's language; null when it did not fail. guardian's text is
 * English and can be more exact than our own list, so English readers get that one.
 */
export function usePaymentFailureText() {
  const t = useTranslations("checkout.failure.reasons");
  const locale = useLocale();

  return (tx: PaymentTransactionSummary | null): string | null => {
    if (!tx?.failureMessage) return null;
    return locale === "en" ? tx.failureMessage : t(tx.failureReason ?? "generic");
  };
}
