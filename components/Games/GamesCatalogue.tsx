"use client";

import { LuGamepad2, LuPlay } from "react-icons/lu";

import { GameCard } from "@/components/Games/GameCard";
import { useGameGallery } from "@/components/Games/useGameGallery";
import { HeroCarousel } from "@/components/Hero/HeroCarousel";
import {
  gameCatalogGridClass,
  heroSectionHeadClass,
  heroSectionTitleClass,
} from "@/components/UI/classTokens";
import { useTranslations } from "@/i18n/I18nProvider";
import { clipOf, coverOf } from "./cover";

/**
 * The games page: the hero, one slide per game, and the catalogue under it.
 *
 * Both come from `useGameGallery`, which the home strip also uses, so no two surfaces can
 * disagree about which games exist or what starting one does.
 */
export function GamesHero() {
  const t = useTranslations("games");
  const { games, opening, play } = useGameGallery();

  return (
    <HeroCarousel
      slides={games.map((entry) => {
        const { min, max } = entry.players;
        const players = min === max ? t("playersExact", { min }) : t("players", { min, max });
        return {
          id: entry.gameId,
          title: entry.title,
          kicker: `${t(`categories.${entry.category}`)} · ${players}`,
          icon: <LuGamepad2 className="shrink-0" aria-hidden="true" />,
          cta: entry.requiresUpgrade ? t("premiumHint") : t("start"),
          ctaIcon: <LuPlay className="fill-current" aria-hidden="true" />,
          art: coverOf(entry.presentation)?.src,
          video: clipOf(entry.presentation),
          accent: entry.presentation?.accent,
        };
      })}
      openingId={opening}
      openingLabel={t("starting")}
      onPress={(index) => play(games[index])}
    />
  );
}

export function GamesCatalogue() {
  const t = useTranslations("games");
  const { games, opening, play } = useGameGallery();

  return (
    <section>
      <div className={heroSectionHeadClass}>
        <h1 className={heroSectionTitleClass}>{t("pickTitle")}</h1>
      </div>
      {games.length === 0 ? (
        <p className="py-16 text-center text-sm text-dashTextDim">{t("empty")}</p>
      ) : (
        <div className={gameCatalogGridClass}>
          {games.map((entry) => (
            <GameCard
              key={entry.gameId}
              entry={entry}
              detailed
              opening={opening === entry.gameId}
              disabled={opening !== null}
              onPlay={play}
            />
          ))}
        </div>
      )}
    </section>
  );
}
