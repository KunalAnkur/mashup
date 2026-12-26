"use client";
import { useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import { ImSpinner2 } from "react-icons/im";
import { useSubmitFeedbackMutation } from "@/lib/store/api/feedbackApi";
import { showSuccess, showError } from "@/utils/toast";
import { useTranslations } from "@/i18n/I18nProvider";
import { PictureModal } from "@/components/UI/PictureModal";
import {
  pictureModalFieldClass,
  pictureModalPrimaryButtonClass,
  pictureModalSecondaryButtonClass,
} from "@/components/UI/classTokens";

const errorTextClass = "mt-1.5 text-[13px] text-rose-300";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId?: string | null;
}

const initialFormData = {
  title: "",
  description: "",
  category: "bug" as "bug" | "feature" | "other",
};

const FeedbackModal = ({ isOpen, onClose, roomId }: FeedbackModalProps) => {
  const [loading, setLoading] = useState(false);
  const roomState = useSelector((state: RootState) => state.room);
  const authState = useSelector((state: RootState) => state.auth);
  const [submitFeedback] = useSubmitFeedbackMutation();
  const [formData, setFormData] = useState(initialFormData);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");
  const tFeedback = useTranslations("feedback");

  const getTitleError = (value: string) => (
    value.trim().length < 3 ? tFeedback("topicMinLength") : ""
  );

  const getDescriptionError = (value: string) => (
    value.trim().length < 10 ? tFeedback("descriptionMinLength") : ""
  );

  const titleError = hasSubmitted ? getTitleError(formData.title) : "";
  const descriptionError = hasSubmitted ? getDescriptionError(formData.description) : "";

  const handleClose = () => {
    setLoading(false);
    setHasSubmitted(false);
    setFormData(initialFormData);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextTitleError = getTitleError(formData.title);
    const nextDescriptionError = getDescriptionError(formData.description);

    setHasSubmitted(true);

    if (nextTitleError || nextDescriptionError) {
      return;
    }

    setLoading(true);
    try {
      const roomDetailsSnapshot = roomState;
      if (authState.isAuthenticated) {
        await submitFeedback({
          ...formData,
          room_id: roomId || undefined,
          room_details: roomDetailsSnapshot
        });
      
        showSuccess(tToast("feedbackSent"));
        handleClose();
      } else {
        showError(tCommon("error"), tToast("pleaseLogin"));
      }
    } catch {
      showError(tCommon("error"), tToast("couldNotSendFeedback"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PictureModal
      open={isOpen}
      onClose={handleClose}
      look="plain"
      closeOnBackdropClick={false}
      closeOnEscape={false}
      overlayClassName="feedback-modal"
      title={tFeedback("windowTitle")}
    >
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
        <div className="flex gap-2">
          {(["bug", "feature", "other"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={formData.category === cat}
              onClick={() => setFormData({ ...formData, category: cat })}
              className={`${pictureModalSecondaryButtonClass} min-w-0 flex-1 !min-h-11 !px-2 ${
                formData.category === cat ? "!bg-pink-500/[0.22] shadow-[inset_0_0_0_2px_#ec4899]" : ""
              }`}
            >
              {tFeedback(`category.${cat}`)}
            </button>
          ))}
        </div>

        <div>
          <input
            type="text"
            placeholder={tFeedback("topic")}
            aria-label={tFeedback("topic")}
            className={pictureModalFieldClass}
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? "feedback-title-error" : undefined}
          />
          {titleError ? (
            <p id="feedback-title-error" className={errorTextClass}>
              {titleError}
            </p>
          ) : null}
        </div>

        <div>
          <textarea
            placeholder={tFeedback("descriptionPlaceholder")}
            aria-label={tFeedback("descriptionPlaceholder")}
            rows={4}
            className={`${pictureModalFieldClass} block min-h-[108px] resize-none`}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            aria-invalid={Boolean(descriptionError)}
            aria-describedby={descriptionError ? "feedback-description-error" : undefined}
          />
          {descriptionError ? (
            <p id="feedback-description-error" className={errorTextClass}>
              {descriptionError}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={loading} className={`${pictureModalPrimaryButtonClass} mt-2`}>
          {loading ? <ImSpinner2 className="animate-spin" size={18} aria-hidden="true" /> : null}
          {tFeedback("sendFeedback")}
        </button>
      </form>
    </PictureModal>
  );
};

export default FeedbackModal;
