"use client";

import { useState } from "react";
import type { CatalogEntry } from "@movmash/arcade-client";
import { LuCrown, LuGamepad2 } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import { useGameGallery } from "@/components/Games/useGameGallery";
import { coverOf } from "@/components/Games/cover";
import {
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
  roomContentHeadingClass,
} from "@/components/UI/classTokens";

/** Games for the room that is already open. */
export const GameSection = ({ onPick }: { onPick: (entry: CatalogEntry) => void }) => {
  const t = useTranslations("room.content");
  const tGames = useTranslations("games");
  const { games } = useGameGallery();
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:pt-7">
      <h2 className={`${roomContentHeadingClass} hidden h-10 shrink-0 items-center !text-2xl lg:mb-3.5 lg:flex lg:px-7`}>
        {t("playTogether")}
      </h2>
      {games.length === 0 ? (
        <p className="p-6 text-center text-sm text-dashTextDim">{tGames("empty")}</p>
      ) : (
        <ul className="grid min-h-0 flex-1 auto-rows-max grid-cols-2 content-start gap-3 overflow-y-auto px-4 pb-6 [scrollbar-width:none] lg:gap-[18px] lg:px-7 lg:pb-7">
          {games.map((entry) => (
            <GameTile key={entry.gameId} entry={entry} onPick={onPick} />
          ))}
        </ul>
      )}
    </div>
  );
};

const GameTile = ({ entry, onPick }: { entry: CatalogEntry; onPick: (entry: CatalogEntry) => void }) => {
  const t = useTranslations("games");
  const [artFailed, setArtFailed] = useState(false);
  const cover = coverOf(entry.presentation);
  const { min, max } = entry.players;
  return (
    <li className="flex flex-col overflow-hidden rounded-[20px] bg-white/[0.055]">
      <div className="flex h-[112px] shrink-0 items-center justify-center bg-white/[0.04] lg:h-[180px]">
        {cover && !artFailed ? (
          // Already published by arcade in three sizes as WebP, as in GameCard.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.src}
            {...(cover.srcSet ? { srcSet: cover.srcSet } : {})}
            sizes="(min-width: 1024px) 420px, 50vw"
            alt=""
            onError={() => setArtFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <LuGamepad2 className="text-4xl text-dashTextMute" />
        )}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 p-3 lg:flex-row lg:items-center lg:py-3.5 lg:pe-3.5 lg:ps-[18px]">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-dashText lg:text-[17px]">{entry.title}</h3>
          <p className="truncate text-[13px] text-dashTextDim">
            {min === max ? t("playersExact", { min }) : t("players", { min, max })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onPick(entry)}
          aria-label={`${entry.requiresUpgrade ? t("premium") : t("start")}: ${entry.title}`}
          className={`${
            entry.requiresUpgrade ? `${appStreamScreenQuietButtonClass} !text-amber-200` : appStreamScreenPrimaryButtonClass
          } !px-4`}
        >
          {entry.requiresUpgrade && <LuCrown />}
          {entry.requiresUpgrade ? t("premium") : t("start")}
        </button>
      </div>
    </li>
  );
};
