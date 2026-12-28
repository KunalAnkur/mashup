"use client";

import { useState } from "react";
import type { CatalogEntry } from "@movmash/arcade-client";
import { LuCrown, LuGamepad2, LuPlay } from "react-icons/lu";
import { ImSpinner2 } from "react-icons/im";

import { useTranslations } from "@/i18n/I18nProvider";
import {
  gameTileClass,
  gameTileCoverClass,
  gameTileImgClass,
  gameTilePlayClass,
  gameTilePremiumClass,
} from "@/components/UI/classTokens";
import { coverOf } from "./cover";

interface GameCardProps {
  entry: CatalogEntry;
  /** True for the /games catalogue: bigger, with the kind of game and a visible Play. */
  detailed?: boolean;
  /** This card is the one opening a room. */
  opening?: boolean;
  /** Some card is opening — every card in the grid waits for it. */
  disabled?: boolean;
  onPlay: (entry: CatalogEntry) => void;
}

/**
 * One game, everywhere a game is offered.
 *
 * Everything drawn here comes from the catalogue entry, which comes from the game's own
 * manifest in arcade — the cover art, the accent colour it falls back to, the title, the
 * player count. Nothing in this file knows what any particular game is, and adding one
 * must never require touching it.
 */
export const GameCard = ({
  entry,
  detailed = false,
  opening = false,
  disabled = false,
  onPlay,
}: GameCardProps) => {
  const t = useTranslations("games");
  const [coverFailed, setCoverFailed] = useState(false);

  const cover = coverFailed ? null : coverOf(entry.presentation);
  const accent = entry.presentation?.accent;
  const glyph = entry.presentation?.glyph;

  const players =
    entry.players.min === entry.players.max
      ? t("playersExact", { min: entry.players.min })
      : t("players", { min: entry.players.min, max: entry.players.max });

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPlay(entry)}
      className={gameTileClass}
    >
      <div
        className={gameTileCoverClass}
        // Tint the box behind the art in the game's own colour, so a cover that is
        // still loading — or one that never arrives — is never a grey hole.
        style={accent ? { backgroundColor: `${accent}1f` } : undefined}
      >
        {cover ? (
          // A plain <img>, deliberately: every picture here is already WebP in the sizes it is
          // shown at, so next/image would only encode it again.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={cover.src}
            src={cover.src}
            {...(cover.srcSet ? { srcSet: cover.srcSet } : {})}
            // Without this the browser assumes the image spans the viewport and takes
            // the biggest file every time — on the dashboard strip that is 81kB where
            // 15kB is the right answer.
            //
            // The strip is four across (170px on a phone), the catalogue two across.
            sizes={detailed ? "(max-width: 760px) 50vw, 600px" : "(max-width: 760px) 170px, 25vw"}
            alt=""
            width={cover.width}
            height={cover.height}
            loading="lazy"
            decoding="async"
            className={gameTileImgClass}
            onError={() => setCoverFailed(true)}
          />
        ) : glyph && accent ? (
          // The manifest's own fallback: path data stroked in the game's accent. It is
          // deliberately not an icon name — costume keeps no map of games to artwork.
          <svg
            viewBox="0 0 24 24"
            width={32}
            height={32}
            fill="none"
            stroke={accent}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={glyph} />
          </svg>
        ) : (
          // A game that declares no art at all. Render it plainly rather than inventing
          // a colour for it.
          <LuGamepad2 size={32} className="text-dashTextMute" />
        )}

        {entry.requiresUpgrade ? (
          <span className={gameTilePremiumClass}>
            <LuCrown aria-hidden="true" />
            {t("premium")}
          </span>
        ) : null}
        {opening ? (
          <span className="absolute inset-0 flex items-center justify-center bg-[#09090c]/60">
            <ImSpinner2 className="animate-spin text-2xl" aria-label={t("starting")} />
          </span>
        ) : null}
      </div>

      <span className={`flex items-center gap-3.5 ${detailed ? "mt-[15px] max-[760px]:mt-2.5" : "mt-3"}`}>
        <span className="min-w-0 flex-1">
          <span className={`line-clamp-2 font-semibold leading-snug ${detailed ? "text-xl max-[760px]:text-[16.5px]" : "text-[16.5px]"}`}>
            {entry.title}
          </span>
          <span className="mt-0.5 block text-[14.5px] text-dashTextDim">
            {detailed ? <span className="max-[760px]:hidden">{t(`categories.${entry.category}`)} · </span> : null}
            {players}
          </span>
        </span>
        {detailed ? (
          <span className={gameTilePlayClass}>
            <LuPlay className="fill-current text-[14px]" aria-hidden="true" />
            {t("play")}
          </span>
        ) : null}
      </span>
    </button>
  );
};

export default GameCard;
