"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PictureModal } from "@/components/UI/PictureModal";
import {
  cancelPauseOptionActiveClass,
  cancelPauseOptionClass,
  cancelPauseOptionDefaultClass,
  cancelReasonOptionClass,
  cancelReasonRadioClass,
  pictureModalFieldClass,
  pictureModalPrimaryButtonClass,
  pictureModalSecondaryButtonClass,
  pictureModalTextButtonClass,
} from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";
import { useTranslations } from "@/i18n/I18nProvider";
import {
  useApplyRetentionOfferMutation,
  useCancelMySubscriptionMutation,
} from "@/lib/store/api/userApi";
import {
  trackCancelFlowStarted,
  trackRetentionOfferAccepted,
  trackRetentionOfferShown,
  trackSubscriptionCancelled,
  type CancelReason,
  type RetentionOfferKind,
} from "@/lib/analytics";
import type { UserSubscription } from "@/types/subscriptionTypes";
import { showError, showSuccess } from "@/utils/toast";

type Step = "reason" | "offer" | "confirm";

const REASONS: CancelReason[] = [
  "together",
  "not_using",
  "price",
  "technical",
  "missing_feature",
  "other",
];

// The reasons a short break or a free month actually answers. "Something broke" or "it is
// missing a feature" is not fixed by a cheaper month, so those go straight to the confirm step
// with their note, and the note is what gets read.
const OFFER_FOR_REASON: Partial<Record<CancelReason, RetentionOfferKind>> = {
  together: "pause",
  not_using: "pause",
  price: "free_month",
};

// Where a note is worth asking for: the reasons a fixed list cannot describe.
const NOTE_REASONS = new Set<CancelReason>(["technical", "missing_feature", "other"]);

const PAUSE_MONTHS = [1, 2, 3] as const;

// Same clamp as guardian's addMonthsUTC, so the date promised here is the date Dodo is given.
function addMonthsUTC(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

interface CancelPlanFlowProps {
  open: boolean;
  onClose: () => void;
  subscription: UserSubscription | null | undefined;
  planName: string;
  isOnHold: boolean;
  formatDate: (value?: string | Date | null) => string | null;
  /** Called with the server's new view of the subscription after a cancel or an offer. */
  onUpdated: (subscription: UserSubscription) => void;
}

/**
 * Cancelling, in three short steps: why, a save offer when one fits the reason, then the
 * confirm that was the whole flow before.
 *
 * Cancelling stays one decision away at every step — "Cancel anyway" sits beside every offer
 * — because the point is to answer the reason, not to make leaving hard. Most long-distance
 * couples who leave do so because they are finally in the same place; for them a break is the
 * right answer, and they come back to a plan that is still on.
 */
export default function CancelPlanFlow({
  open,
  onClose,
  subscription,
  planName,
  isOnHold,
  formatDate,
  onUpdated,
}: CancelPlanFlowProps) {
  const t = useTranslations("subscription");
  const [step, setStep] = useState<Step>("reason");
  const [reason, setReason] = useState<CancelReason | null>(null);
  const [note, setNote] = useState("");
  const [pauseMonths, setPauseMonths] = useState<number>(1);
  const [cancelMySubscription, { isLoading: isCancelling }] = useCancelMySubscriptionMutation();
  const [applyRetentionOffer, { isLoading: isApplyingOffer }] = useApplyRetentionOfferMutation();
  const isBusy = isCancelling || isApplyingOffer;

  const planSlug = subscription?.plan?.slug;
  const offer = reason && subscription?.retention_offer_available ? OFFER_FOR_REASON[reason] : undefined;
  const offerMonths = offer === "free_month" ? 1 : pauseMonths;
  const nextBilling = subscription?.end_date ? new Date(subscription.end_date) : null;
  const movedBillingDate =
    nextBilling && !Number.isNaN(nextBilling.getTime())
      ? formatDate(addMonthsUTC(nextBilling, offerMonths))
      : null;

  // Every opening starts fresh at the first step.
  useEffect(() => {
    if (!open) return;
    setStep("reason");
    setReason(null);
    setNote("");
    setPauseMonths(1);
    trackCancelFlowStarted(planSlug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    if (!isBusy) onClose();
  };

  const continueFromReason = () => {
    if (!reason) return;
    if (offer) {
      trackRetentionOfferShown(offer, reason);
      setStep("offer");
    } else {
      setStep("confirm");
    }
  };

  const handleAcceptOffer = async () => {
    if (!offer || !reason) return;
    try {
      const response = await applyRetentionOffer({
        offer,
        months: offerMonths,
        reason,
      }).unwrap();
      trackRetentionOfferAccepted(offer, reason, offerMonths);
      onUpdated(response.data);
      showSuccess(
        t(offer === "pause" ? "cancelFlow.toast.paused" : "cancelFlow.toast.freeMonth", {
          date: formatDate(response.data.end_date) ?? movedBillingDate ?? "",
        }),
      );
      onClose();
    } catch {
      showError(
        t("cancelFlow.toast.offerFailedTitle"),
        t("cancelFlow.toast.offerFailedDefault"),
      );
    }
  };

  const handleCancel = async () => {
    try {
      const trimmedNote = note.trim();
      const response = await cancelMySubscription(
        reason ? { reason: trimmedNote ? `${reason}: ${trimmedNote}` : reason } : undefined,
      ).unwrap();
      trackSubscriptionCancelled(reason, planSlug);
      onUpdated(response.data);
      // An on-hold plan ends on the spot — there is no billing period left to wait out — so
      // it gets its own confirmation rather than "stops renewing at the end of the period".
      showSuccess(t(isOnHold ? "toast.cancelOnHoldSuccess" : "toast.cancelSuccess"));
      onClose();
    } catch {
      showError(
        t("toast.cancelFailedTitle"),
        t("toast.cancelFailedDefault"),
      );
    }
  };

  const frame = {
    open,
    onClose: close,
    closeDisabled: isBusy,
    closeOnBackdropClick: !isBusy,
    closeOnEscape: !isBusy,
  };
  const keepButton = (
    <button type="button" onClick={close} disabled={isBusy} className={pictureModalTextButtonClass}>
      {t("cancelModal.keepPlan")}
    </button>
  );

  if (step === "offer" && offer) {
    const isPause = offer === "pause";
    const message = t(isPause ? "cancelFlow.pauseMessage" : "cancelFlow.freeMonthMessage", { plan: planName });
    return (
      <PictureModal
        {...frame}
        look="top"
        art={isPause ? roomWindowArt.hourglass : roomWindowArt.invite}
        title={isPause ? t("cancelFlow.pauseTitle") : t("cancelFlow.freeMonthTitle", { plan: planName })}
        text={
          movedBillingDate ? `${message} ${t("cancelFlow.nextPaymentOn", { date: movedBillingDate })}` : message
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleAcceptOffer}
              disabled={isBusy}
              className={pictureModalPrimaryButtonClass}
            >
              {isApplyingOffer
                ? t("cancelFlow.applying")
                : isPause
                  ? t("cancelFlow.pauseCta", { duration: t(`cancelFlow.monthOptions.${pauseMonths}`) })
                  : t("cancelFlow.freeMonthCta")}
            </button>
            <button
              type="button"
              onClick={() => setStep("confirm")}
              disabled={isBusy}
              className={pictureModalTextButtonClass}
            >
              {t("cancelFlow.cancelAnyway")}
            </button>
          </>
        }
      >
        {isPause ? (
          <div className="mt-4 flex gap-2">
            {PAUSE_MONTHS.map((months) => (
              <button
                key={months}
                type="button"
                aria-pressed={pauseMonths === months}
                onClick={() => setPauseMonths(months)}
                className={`${cancelPauseOptionClass} ${
                  pauseMonths === months ? cancelPauseOptionActiveClass : cancelPauseOptionDefaultClass
                }`}
              >
                {t(`cancelFlow.monthOptions.${months}`)}
              </button>
            ))}
          </div>
        ) : subscription?.plan?.billing_cycle === "monthly" ? (
          <p className="mt-3 text-[13px] leading-snug text-dashTextDim">
            {t("cancelFlow.yearlyHint")}{" "}
            <Link href="/pricing" className="font-semibold text-pink-300 hover:text-pink-200">
              {t("cancelFlow.yearlyLink")}
            </Link>
          </p>
        ) : null}
      </PictureModal>
    );
  }

  if (step === "confirm") {
    return (
      <PictureModal
        {...frame}
        look="top"
        art={roomWindowArt.curtain}
        title={t("cancelModal.title", { plan: planName })}
        text={t(isOnHold ? "cancelModal.onHoldMessage" : "cancelModal.message", { plan: planName })}
        actions={
          <>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isBusy}
              className={pictureModalSecondaryButtonClass}
            >
              {isCancelling ? t("cancelModal.cancelling") : t("cancelPlan")}
            </button>
            {keepButton}
          </>
        }
      />
    );
  }

  return (
    <PictureModal
      {...frame}
      look="plain"
      title={t("cancelFlow.reasonTitle")}
      text={t("cancelFlow.reasonSubtitle")}
      actions={
        <>
          <button
            type="button"
            onClick={continueFromReason}
            disabled={!reason}
            className={pictureModalSecondaryButtonClass}
          >
            {t("cancelFlow.continue")}
          </button>
          {keepButton}
        </>
      }
    >
      <fieldset className="mt-3">
        <legend className="sr-only">{t("cancelFlow.reasonSubtitle")}</legend>
        {REASONS.map((key) => (
          <label key={key} className={cancelReasonOptionClass}>
            <input
              type="radio"
              name="cancel-reason"
              checked={reason === key}
              onChange={() => setReason(key)}
              className={cancelReasonRadioClass}
            />
            {t(`cancelFlow.reasons.${key}`)}
          </label>
        ))}
      </fieldset>
      {reason && NOTE_REASONS.has(reason) ? (
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value.slice(0, 500))}
          placeholder={t("cancelFlow.notePlaceholder")}
          aria-label={t("cancelFlow.notePlaceholder")}
          rows={3}
          className={`${pictureModalFieldClass} mt-2 resize-none`}
        />
      ) : null}
    </PictureModal>
  );
}
