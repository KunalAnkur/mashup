"use client";

import { LuListPlus, LuPlay, LuPlus } from "react-icons/lu";
import { ImSpinner2 } from "react-icons/im";
import { useTranslations } from "@/i18n/I18nProvider";
import {
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
  roomContentFooterButtonClass,
  roomContentHeadingClass,
} from "@/components/UI/classTokens";

interface ContentReadyProps {
  title: string;
  /** What fills the big picture. */
  children: React.ReactNode;
  /** Under the picture, before the buttons. */
  tiles?: React.ReactNode;
  add?: { onClick: () => void; busy?: boolean };
  /** Open above the tiles. Leave out while closed. */
  addPanel?: { content: React.ReactNode; onClose: () => void };
  buttons: React.ReactNode;
}

/** After something was chosen: the video big, the others small below it, and what to do with them. */
export const ContentReady = ({ title, children, tiles, add, addPanel, buttons }: ContentReadyProps) => {
  const tStream = useTranslations("stream");
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 px-4 pb-6 [scrollbar-width:none] [@media(max-height:480px)]:max-lg:overflow-y-auto [@media(max-height:480px)]:max-lg:pb-3 lg:p-7">
      <h2 className={`${roomContentHeadingClass} !text-xl lg:flex lg:h-10 lg:items-center lg:pe-16 lg:!text-2xl [@media(max-height:480px)]:max-lg:hidden`}>{title}</h2>
      <div className="relative min-h-[120px] w-full flex-1 overflow-hidden rounded-[18px] bg-black max-lg:max-h-[56vw]">{children}</div>

      <div className="relative flex flex-col gap-3.5 max-lg:flex-1 max-lg:justify-between lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:pt-1.5">
        {tiles && add && (
          <div className="flex min-w-0 gap-2.5">
            <ul className="flex min-w-0 gap-2.5 overflow-x-auto [scrollbar-width:none]">{tiles}</ul>
            <button
              type="button"
              onClick={add.onClick}
              disabled={add.busy}
              aria-expanded={addPanel !== undefined}
              aria-label={tStream("fileAdd")}
              className={`flex aspect-[16/9] w-[104px] shrink-0 items-center justify-center rounded-dashSm bg-white/[0.085] text-2xl text-dashText transition-colors hover:bg-white/[0.13] lg:w-[112px] ${
                addPanel ? "outline outline-[3px] -outline-offset-[3px] outline-pink-600" : ""
              }`}
            >
              {add.busy ? <ImSpinner2 className="animate-spin" /> : <LuPlus />}
            </button>
          </div>
        )}
        <div className="flex gap-2.5 lg:ms-auto lg:shrink-0">{buttons}</div>
        {addPanel && (
          <div
            className="absolute inset-x-0 bottom-full z-20 mb-3 lg:end-auto lg:w-[460px]"
            onKeyDown={(event) => {
              // Closes this, not the whole window.
              if (event.key !== "Escape") return;
              event.stopPropagation();
              addPanel.onClose();
            }}
          >
            <button type="button" tabIndex={-1} aria-hidden onClick={addPanel.onClose} className="fixed inset-0 -z-10 cursor-default" />
            {addPanel.content}
          </div>
        )}
      </div>
    </div>
  );
};

/** "Add to playlist" and "Play now". In a room with nothing on yet both mean the same: one button. */
export const AddOrPlay = ({
  hasContent,
  disabled,
  onCommit,
}: {
  hasContent: boolean;
  disabled: boolean;
  onCommit: (playNow: boolean) => void;
}) => {
  const t = useTranslations("room.content");
  return (
    <>
      {hasContent && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onCommit(false)}
          className={`${appStreamScreenQuietButtonClass} ${roomContentFooterButtonClass}`}
        >
          <LuListPlus className="shrink-0 text-lg" />
          {t("addToPlaylist")}
        </button>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onCommit(true)}
        className={`${appStreamScreenPrimaryButtonClass} ${roomContentFooterButtonClass}`}
      >
        <LuPlay className="shrink-0 text-lg" />
        {t("playNow")}
      </button>
    </>
  );
};
