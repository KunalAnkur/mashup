"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { LuBookOpen, LuGamepad2, LuPlay, LuSquarePlay } from "react-icons/lu";

import { HeroCarousel, type HeroSlide } from "@/components/Hero/HeroCarousel";
import { useI18n, useTranslations } from "@/i18n/I18nProvider";
import { trackDiscoverSlideViewed } from "@/lib/analytics";
import { fitOf, isBoosted, orderSlides, textOf, type DiscoverSlide } from "@/lib/discover";
import type { RootState } from "@/lib/store";
import { useDiscoverAction } from "./useDiscoverAction";
import { useResolvedSlides } from "./useResolvedSlides";

/** Past this it stops being a hero and becomes a list. */
const MAX_SLIDES = 8;

const ICON = {
  game: <LuGamepad2 className="shrink-0" aria-hidden="true" />,
  watch: <LuSquarePlay className="shrink-0" aria-hidden="true" />,
  link: <LuBookOpen className="shrink-0" aria-hidden="true" />,
};

/**
 * The home hero: a rotating answer to "what could we do together right now".
 *
 * Games, videos and articles are all the same kind of slide here on purpose. Nothing in this
 * file knows what any particular slide points at; that lives in the action, and the words live
 * in the CMS.
 */
export function DiscoverCarousel({ slides }: { slides: DiscoverSlide[] }) {
  const { locale } = useI18n();
  const t = useTranslations("home");
  const resolved = useResolvedSlides(slides);
  const { run, pending } = useDiscoverAction();
  const note = useGreeting();

  const ordered = useMemo(() => orderSlides(resolved, { limit: MAX_SLIDES }), [resolved]);

  const heroSlides = useMemo<HeroSlide[]>(
    () =>
      ordered.map((slide) => {
        const label =
          textOf(slide.eyebrow, locale) || t(isBoosted(slide) ? "discover.new" : `discover.${slide.category}`);
        return {
          id: slide.id,
          title: textOf(slide.title, locale),
          kicker: [label, textOf(slide.meta, locale)].filter(Boolean).join(" · "),
          icon: ICON[slide.action.kind],
          cta: textOf(slide.ctaLabel, locale) || t(`discover.cta.${slide.action.kind}`),
          ctaIcon:
            slide.action.kind === "link" ? (
              <LuBookOpen aria-hidden="true" />
            ) : (
              <LuPlay className="fill-current" aria-hidden="true" />
            ),
          art: slide.media.src,
          artFallback: slide.media.fallbackSrc,
          video: slide.media.video,
          framed: fitOf(slide) === "contain",
          accent: slide.accent,
        };
      }),
    [ordered, locale, t],
  );

  /**
   * Report the slide in front, once each for the life of the page: autoplay would otherwise
   * count a view every few seconds for as long as a tab is left open.
   */
  const seen = useRef(new Set<string>());
  const onView = useCallback(
    (index: number) => {
      const slide = ordered[index];
      if (!slide || seen.current.has(slide.id)) return;
      seen.current.add(slide.id);
      trackDiscoverSlideViewed({
        slideId: slide.id,
        category: slide.category,
        position: index,
        action: slide.action.kind,
        boosted: isBoosted(slide),
      });
    },
    [ordered],
  );

  return (
    <HeroCarousel
      slides={heroSlides}
      openingId={pending}
      openingLabel={t("starting")}
      onPress={(index) => run(ordered[index], index)}
      onView={onView}
      note={note}
    />
  );
}

/** "Good evening, Maya" for a signed-in person, by their own clock. Guests have no name to use. */
function useGreeting(): string | undefined {
  const t = useTranslations("home");
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);

  const name = isAuthenticated && !user?.isGuestUser ? user?.name?.trim().split(/\s+/)[0] : "";
  if (!name || hour === null) return undefined;
  const key = hour >= 5 && hour < 12 ? "greetMorning" : hour >= 12 && hour < 18 ? "greetAfternoon" : "greetEvening";
  return t(key, { name });
}

export default DiscoverCarousel;
