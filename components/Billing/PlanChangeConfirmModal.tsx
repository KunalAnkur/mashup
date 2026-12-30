"use client";

import { useEffect } from "react";
import { PictureModal } from "@/components/UI/PictureModal";
import { pictureModalPrimaryButtonClass, pictureModalTextButtonClass } from "@/components/UI/classTokens";
import { roomWindowArt } from "@/constants/assets";
import {
  useLazyPreviewChangePlanQuery,
  useChangePlanMutation,
} from "@/lib/store/api/billingApi";
import { formatPlanDate, formatPlanPrice } from "@/utils/subscription";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { showError, showSuccess } from "@/utils/toast";

type Props = {
  open: boolean;
  onClose: () => void;
  targetPlanSlug: string | null;
  targetPlanName: string;
  onChanged?: () => void;
};

export default function PlanChangeConfirmModal({
  open,
  onClose,
  targetPlanSlug,
  targetPlanName,
  onChanged,
}: Props) {
  const t = useTranslations("planChange");
  const locale = useLocale();
  const [
    fetchPreview,
    { data: previewResponse, isFetching: isPreviewLoading, error: previewError },
  ] = useLazyPreviewChangePlanQuery();
  const [changePlan, { isLoading: isChanging }] = useChangePlanMutation();

  useEffect(() => {
    if (open && targetPlanSlug) {
      fetchPreview(targetPlanSlug);
    }
  }, [open, targetPlanSlug, fetchPreview]);

  const preview = previewResponse?.data;

  const handleConfirm = async () => {
    if (!targetPlanSlug) return;

    try {
      await changePlan(targetPlanSlug).unwrap();
      onClose();
      showSuccess(
        preview?.direction === "downgrade" ? t("downgradeStarted") : t("upgradeStarted"),
      );
      onChanged?.();
    } catch {
      showError(t("changeFailedTitle"), t("changeFailedDefault"));
    }
  };

  const date = formatPlanDate(preview?.nextBillingDate, locale) ?? "";
  const failed = !isPreviewLoading && (!!previewError || !preview);

  return (
    <PictureModal
      open={open}
      onClose={onClose}
      look="top"
      art={roomWindowArt.together}
      title={t("title", { plan: targetPlanName })}
      text={
        isPreviewLoading
          ? t("loadingPreview")
          : failed || !preview
            ? t("changeFailedDefault")
            : preview.direction === "upgrade"
              ? t("upgradeMessage", {
                  // Isolated, so Arabic keeps the $ in front of the number.
                  amount: `\u2066${formatPlanPrice(preview.amountDueToday, preview.currency)}\u2069`,
                  date,
                })
              : t("downgradeMessage", { plan: targetPlanName, date })
      }
      closeDisabled={isChanging}
      closeOnBackdropClick={!isChanging}
      closeOnEscape={!isChanging}
      actions={
        <>
          {failed ? null : (
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isChanging || isPreviewLoading}
              className={pictureModalPrimaryButtonClass}
            >
              {isChanging ? t("confirming") : t("confirmChange")}
            </button>
          )}
          <button type="button" onClick={onClose} disabled={isChanging} className={pictureModalTextButtonClass}>
            {t("keepCurrentPlan")}
          </button>
        </>
      }
    />
  );
}
