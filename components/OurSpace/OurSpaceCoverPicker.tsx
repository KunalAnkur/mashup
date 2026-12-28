"use client";

import { useState } from "react";
import { ImSpinner2 } from "react-icons/im";
import { LuCheck, LuX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { COVERS, coverArt, type CoverKey } from "@/constants/assets";
import { Modal } from "@/components/UI";
import { trackOurSpace } from "@/lib/analytics";
import { useUpdateCoverMutation } from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";

/** Ready before the page changes, so the top never flashes empty. A picture that fails still saves. */
const loaded = (url: string) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = url;
    window.setTimeout(resolve, 4000);
  });

/**
 * "Choose your cover": the paintings for the top of Our space. One tap saves it for both of you,
 * like the window for your picture (components/UI/AvatarPicker).
 */
export default function OurSpaceCoverPicker({
  open,
  onClose,
  current,
}: {
  open: boolean;
  onClose: () => void;
  current: CoverKey;
}) {
  const t = useTranslations("ourSpace.cover");
  const [updateCover] = useUpdateCoverMutation();
  const [saving, setSaving] = useState<CoverKey | null>(null);

  const pick = async (key: CoverKey) => {
    if (saving) return;
    if (key === current) return onClose();
    setSaving(key);
    try {
      const art = coverArt(key);
      await loaded(window.matchMedia("(max-width: 520px)").matches ? art.phone : art.wide);
      await updateCover(key).unwrap();
      trackOurSpace("our_space_cover_changed", { cover: key });
      showSuccess(t("saved"));
      onClose();
    } catch {
      showError(t("failed"));
    } finally {
      setSaving(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      closeOnBackdropClick={!saving}
      closeOnEscape={!saving}
      ariaLabel={t("title")}
      overlayClassName="!bg-[rgba(9,8,12,.72)] !backdrop-blur-none"
      panelClassName="max-w-[720px]"
    >
      <div
        data-cover-picker=""
        className="flex max-h-[calc(100dvh-32px)] w-full flex-col gap-4 rounded-[28px] bg-[#15111a] pt-6 text-[#f6f4f2]"
      >
        <div className="flex items-start justify-between gap-3 px-6 max-sm:px-4">
          <div>
            <h2 className="m-0 text-2xl font-bold max-sm:text-[21px]">{t("title")}</h2>
            <p className="m-0 mt-1 text-[15px] text-[#b7b2ba]">{t("hint")}</p>
          </div>
          <button
            type="button"
            aria-label={t("close")}
            disabled={Boolean(saving)}
            className="-me-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center text-[#8f8994] transition-colors hover:text-white"
            onClick={onClose}
          >
            <LuX size={20} />
          </button>
        </div>
        {/* The inner space keeps the chosen picture's ring from being cut off by the scroll. */}
        <div
          role="radiogroup"
          aria-label={t("title")}
          className="grid min-h-0 auto-rows-max grid-cols-2 gap-3 overflow-y-auto overscroll-contain px-6 pb-6 pt-1 max-sm:gap-2.5 max-sm:px-4 max-sm:pb-4 sm:grid-cols-3"
        >
          {COVERS.map((key, i) => {
            const chosen = key === current;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={t("option", { n: i + 1 })}
                disabled={Boolean(saving)}
                onClick={() => pick(key)}
                className={`relative aspect-[8/5] w-full overflow-hidden rounded-2xl bg-[#241c2a] transition-shadow ${
                  chosen ? "shadow-[0_0_0_3px_#f472b6]" : "hover:shadow-[0_0_0_2px_rgba(255,255,255,.55)]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverArt(key).small} alt="" className="h-full w-full object-cover" />
                {saving === key ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xl text-white">
                    <ImSpinner2 className="animate-spin" />
                  </span>
                ) : chosen ? (
                  <span className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-pink-400 text-white">
                    <LuCheck size={15} strokeWidth={3.5} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
