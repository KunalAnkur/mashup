"use client";

import { useEffect, useRef, useState } from "react";
import { ImSpinner2 } from "react-icons/im";
import { LuPlay, LuPlus, LuX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { useDropdownDismiss } from "./useDropdownDismiss";
import {
  appStreamScreenArtSurfaceClass,
  appStreamScreenPreviewFrameClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenTitleClass,
} from "./classTokens";

const TILE_WIDTH = "w-[100px] shrink-0 sm:w-[120px] xl:w-[150px]";

interface ReadyStageProps {
  title: string;
  /** What fills the big picture. */
  children: React.ReactNode;
  /** Under the picture on a phone, over its corner on a computer. */
  tip?: React.ReactNode;
  /** `ReadyTile`s. */
  tiles: React.ReactNode;
  add: { onClick: () => void; busy?: boolean };
  /** Open above the tiles, next to "Add". Leave out while closed. */
  addPanel?: { content: React.ReactNode; onClose: () => void };
  start: { onClick: () => void; disabled: boolean; busy: boolean };
}

/**
 * The last step of a "watch together" page (/stream, /sync): the chosen video big, the others
 * as small pictures below it, and one button that opens the room.
 */
export const ReadyStage = ({ title, children, tip, tiles, add, addPanel, start }: ReadyStageProps) => {
  const tStream = useTranslations("stream");
  const rootRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);
  const [addRefs] = useState([addRef]);
  useDropdownDismiss({ isOpen: !!addPanel, onClose: () => addPanel?.onClose(), refs: addRefs });

  // On a small phone the button that was tapped is far down: show this screen from its top.
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div ref={rootRef} className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-4 lg:px-4">
      <h1 className={appStreamScreenTitleClass}>{title}</h1>

      <div className="relative flex flex-col gap-3">
        <div
          className={`${appStreamScreenPreviewFrameClass} relative aspect-[16/10] max-h-[calc(100dvh-300px)] min-h-[260px] w-full sm:aspect-video sm:min-h-[340px]`}
        >
          {children}
        </div>
        {tip}
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="relative flex min-w-0 gap-3 xl:gap-4">
          <ul className="flex min-w-0 gap-3 overflow-x-auto [scrollbar-width:none] xl:gap-4">{tiles}</ul>
          {/* Beside the list, not in it: always in reach, however many there are. */}
          <div ref={addRef} className="contents">
            <button
              type="button"
              onClick={add.onClick}
              disabled={add.busy}
              aria-expanded={addPanel !== undefined}
              className={`${TILE_WIDTH} group flex flex-col gap-2.5 text-start text-sm font-semibold text-dashTextDim`}
            >
              <span
                className={`flex aspect-[16/9] w-full items-center justify-center rounded-dashSm bg-white/[0.08] text-2xl text-dashText transition-colors group-hover:bg-white/[0.12] ${
                  addPanel ? "outline outline-[3px] -outline-offset-[3px] outline-pink-600" : ""
                }`}
              >
                {add.busy ? <ImSpinner2 className="animate-spin" /> : <LuPlus />}
              </span>
              {tStream("fileAdd")}
            </button>
            {addPanel && (
              // "safe end": ends at the Add tile, and never runs off the start of the row.
              <div className="pointer-events-none absolute inset-x-0 bottom-full z-20 mb-3 flex [justify-content:safe_end]">
                <div className="pointer-events-auto w-[min(560px,calc(100vw-32px))] shrink-0 md:w-[min(560px,calc(100vw-272px))]">{addPanel.content}</div>
              </div>
            )}
          </div>
        </div>
        <div className="sticky bottom-0 z-10 bg-primaryDark pb-1 pt-2 lg:static lg:bg-transparent lg:py-0">
          <button
            type="button"
            onClick={start.onClick}
            disabled={start.disabled || start.busy}
            className={`${appStreamScreenPrimaryButtonClass} !h-14 w-full shrink-0 whitespace-nowrap !text-base lg:w-auto lg:!px-8`}
          >
            {start.busy ? <ImSpinner2 className="animate-spin" /> : <LuPlay />}
            {start.busy ? tStream("starting") : tStream("startWatching")}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ReadyTileProps {
  name: string;
  thumbnail?: string | null;
  /** Shown while there is no picture. */
  icon: React.ReactNode;
  /** Small mark over the picture: the site a link comes from. */
  badge?: React.ReactNode;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
  /** Only the picture (the room's window, where the name is on the big picture). */
  compact?: boolean;
}

export const ReadyTile = ({ name, thumbnail, icon, badge, active, onSelect, onRemove, compact = false }: ReadyTileProps) => {
  const tStream = useTranslations("stream");
  const [failedPicture, setFailedPicture] = useState<string | null>(null);
  const hasPicture = !!thumbnail && thumbnail !== failedPicture;
  return (
    <li className={`${compact ? "w-[104px] shrink-0 lg:w-[112px]" : TILE_WIDTH} relative`}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        title={name}
        className={`flex w-full flex-col gap-2.5 text-start text-sm font-semibold ${active ? "text-dashText" : "text-dashTextDim"}`}
      >
        <span
          className={`relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-dashSm text-2xl text-pink-200 transition-opacity ${appStreamScreenArtSurfaceClass} ${
            active ? "outline outline-[3px] -outline-offset-[3px] outline-dashText" : "opacity-75 hover:opacity-100"
          }`}
        >
          {hasPicture ? (
            // A blob: URL, or a picture from any site: next/image cannot load those.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumbnail} alt="" onError={() => setFailedPicture(thumbnail)} className="h-full w-full object-cover" />
          ) : (
            icon
          )}
          {hasPicture && badge && (
            <span className="absolute bottom-1.5 start-1.5 flex h-6 items-center rounded-lg bg-[rgba(12,10,15,0.78)] px-1.5 text-sm">
              {badge}
            </span>
          )}
        </span>
        <span dir="auto" className={compact ? "sr-only" : "w-full truncate"}>
          {name}
        </span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={tStream("fileRemove", { name })}
        className="absolute end-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-[rgba(12,10,15,0.78)] text-sm text-dashText transition-colors hover:text-rose-400"
      >
        <LuX strokeWidth={2.5} />
      </button>
    </li>
  );
};
