"use client";

import { useRouter } from "next/navigation";
import { LuChevronRight } from "react-icons/lu";

import { useTranslations } from "@/i18n/I18nProvider";
import { GameCard } from "@/components/Games/GameCard";
import { useGameGallery } from "@/components/Games/useGameGallery";
import {
  gameStripGridClass,
  heroSectionHeadClass,
  heroSectionLinkClass,
  heroSectionTitleClass,
} from "../UI/classTokens";

const GamesPreviewSection = () => {
  const router = useRouter();
  const t = useTranslations("home");
  const { games, opening, play } = useGameGallery();

  if (games.length === 0) return null;

  return (
    <section>
      <div className={heroSectionHeadClass}>
        <h2 className={heroSectionTitleClass}>{t("playGame")}</h2>
        <button type="button" onClick={() => router.push("/games")} className={heroSectionLinkClass}>
          {t("allGames")}
          <LuChevronRight className="rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>

      <div className={gameStripGridClass}>
        {games.map((entry) => (
          <GameCard
            key={entry.gameId}
            entry={entry}
            opening={opening === entry.gameId}
            disabled={opening !== null}
            onPlay={play}
          />
        ))}
      </div>
    </section>
  );
};

export default GamesPreviewSection;
