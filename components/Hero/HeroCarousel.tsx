"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ImSpinner2 } from "react-icons/im";

import { HeroVideo } from "@/components/Hero/HeroVideo";
import { isRtlLocale } from "@/i18n/config";
import { useLocale } from "@/i18n/I18nProvider";
import {
  heroArtClass,
  heroClipScrimClass,
  heroCopyClass,
  heroCtaClass,
  heroDotClass,
  heroDotsClass,
  heroFrameClass,
  heroKickerClass,
  heroNoteClass,
  heroPictureClass,
  heroScrimClass,
  heroSlideClass,
  heroTitleClass,
  heroTitleLongClass,
  heroTitleShortClass,
} from "@/components/UI/classTokens";

const AUTOPLAY_MS = 5000;
/** Titles come from the CMS at any length; past this they get the smaller size. */
const LONG_TITLE = 34;

export interface HeroSlide {
  id: string;
  title: string;
  /** The small line over the title: "Video · 3 hours". */
  kicker: string;
  icon: ReactNode;
  cta: string;
  ctaIcon: ReactNode;
  art?: string;
  /** Shown when `art` does not load. */
  artFallback?: string;
  /** A silent clip over `art` while this slide is in front. */
  video?: string;
  /** Framed inside the picture area instead of filling it. */
  framed?: boolean;
  /** Tints the picture area when there is no picture. */
  accent?: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  /** The slide whose room is opening; every button waits for it. */
  openingId?: string | null;
  openingLabel: string;
  onPress: (index: number) => void;
  onView?: (index: number) => void;
  /** A line over every slide's title: the greeting. */
  note?: string;
}

/**
 * One picture, edge to edge, with one thing to press. It moves on by itself; the dots are the
 * only controls. Home fills it from Sanity and the games page from the arcade catalogue.
 */
export function HeroCarousel({ slides, openingId = null, openingLabel, onPress, onView, note }: HeroCarouselProps) {
  const locale = useLocale();
  // Embla moves left-to-right unless told otherwise; in Arabic the hero went blank.
  const [emblaRef, embla] = useEmblaCarousel({
    loop: true,
    align: "start",
    direction: isRtlLocale(locale) ? "rtl" : "ltr",
  });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  /** How long the clip of a slide runs, once it is really playing. */
  const [clips, setClips] = useState<Readonly<Record<string, number>>>({});
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    onSelect();
    embla.on("select", onSelect);
    embla.on("reInit", onSelect);
    return () => {
      embla.off("select", onSelect);
      embla.off("reInit", onSelect);
    };
  }, [embla]);

  // A clip is shown once to its end; everything else gets the usual time.
  const stay = clips[slides[selected]?.id ?? ""] ?? AUTOPLAY_MS;

  useEffect(() => {
    if (!embla || paused || openingId || slides.length < 2) return;
    // Less motion asked for: it stays still and the dots still work.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => embla.scrollNext(), stay);
    return () => clearTimeout(timer);
  }, [embla, paused, openingId, selected, slides.length, stay]);

  useEffect(() => {
    onView?.(selected);
  }, [onView, selected]);

  const markBroken = useCallback((src: string) => setBroken((was) => new Set(was).add(src)), []);

  const onClip = useCallback(
    (id: string, ms: number) => setClips((was) => (was[id] === ms ? was : { ...was, [id]: ms })),
    [],
  );

  if (slides.length === 0) return null;

  return (
    <section className={heroFrameClass}>
      <div className="absolute inset-0 overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {slides.map((slide, index) => {
            const art = [slide.art, slide.artFallback].find((src) => src && !broken.has(src));
            const opening = openingId === slide.id;

            return (
              <div key={slide.id} className={heroSlideClass} inert={selected !== index}>
                <div
                  className={heroPictureClass}
                  style={!art && slide.accent ? { backgroundColor: `${slide.accent}33` } : undefined}
                >
                  {art ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={art}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      decoding="async"
                      onError={() => markBroken(art)}
                      className={`${heroArtClass} ${slide.framed ? "object-contain p-8" : "object-cover"}`}
                    />
                  ) : null}
                  {slide.video ? (
                    <HeroVideo id={slide.id} src={slide.video} active={selected === index} onPlaying={onClip} />
                  ) : null}
                  <span className={slide.video ? heroClipScrimClass : heroScrimClass} aria-hidden="true" />
                </div>

                {/* Only the words and the button hold it still: the picture is the size of the
                    page, so a resting mouse anywhere on it would stop it for good. */}
                <div
                  className={heroCopyClass}
                  onMouseEnter={() => setPaused(true)}
                  onMouseLeave={() => setPaused(false)}
                  onFocusCapture={() => setPaused(true)}
                  onBlurCapture={() => setPaused(false)}
                >
                  <div className="min-w-0 max-w-[760px]">
                    {note ? <p className={heroNoteClass}>{note}</p> : null}
                    <p className={heroKickerClass}>
                      {slide.icon}
                      <span className="line-clamp-2">{slide.kicker}</span>
                    </p>
                    <h2
                      className={`${heroTitleClass} ${
                        slide.title.length > LONG_TITLE ? heroTitleLongClass : heroTitleShortClass
                      }`}
                    >
                      {slide.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={openingId !== null}
                    onClick={() => onPress(index)}
                    className={heroCtaClass}
                  >
                    {opening ? <ImSpinner2 className="animate-spin" aria-hidden="true" /> : slide.ctaIcon}
                    {opening ? openingLabel : slide.cta}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {slides.length > 1 ? (
        <div className={heroDotsClass}>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={slide.title}
              aria-current={selected === index}
              onClick={() => embla?.scrollTo(index)}
              className={heroDotClass}
            >
              <span className={selected === index ? "bg-white" : "bg-white/40"} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
