"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { findGifs } from "@/lib/klipy";
import type { ChatGif } from "@/types/chatTypes";

/** What each word looks for. KLIPY knows the English words best. */
const MOODS = { popular: "", love: "love", haha: "laughing", wow: "wow", hug: "hug", sad: "sad" } as const;
type Mood = keyof typeof MOODS;

const SEARCH_DELAY_MS = 450;
const WIDE_PX = 330;
const LOADING_SHAPES = [1, 0.75, 1.25, 1, 0.8, 1.1, 0.75, 1, 1.25];

/** Each GIF goes under the shortest column, so they stay in KLIPY's order from top to bottom. */
function inColumns<T>(items: T[], count: number, heightOf: (item: T) => number): T[][] {
  const columns = Array.from({ length: count }, () => ({ height: 0, items: [] as T[] }));
  for (const item of items) {
    const shortest = columns.reduce((best, column) => (column.height < best.height ? column : best));
    shortest.items.push(item);
    shortest.height += heightOf(item) + 0.05;
  }
  return columns.map((column) => column.items);
}

interface GifPickerProps {
  /** One tap sends. `query` is empty for the popular ones. */
  onPick: (gif: ChatGif, query: string) => void;
  onClose: () => void;
  /** On a phone it covers the whole panel, so it needs its own way out. */
  phone: boolean;
}

export const GifPicker = ({ onPick, onClose, phone }: GifPickerProps) => {
  const t = useTranslations("panel.chat.gifs");
  const locale = useLocale();
  const [text, setText] = useState("");
  const [mood, setMood] = useState<Mood>("popular");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [gifs, setGifs] = useState<ChatGif[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [more, setMore] = useState(false);
  const [columns, setColumns] = useState(phone ? 3 : 2);
  const scrollRef = useRef<HTMLDivElement>(null);

  const look = useCallback((next: string) => {
    setQuery((now) => {
      if (now === next) return now;
      setGifs([]);
      setPage(1);
      setStatus("loading");
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return next;
    });
  }, []);

  // Not on every letter: each search is a request.
  useEffect(() => {
    const timer = setTimeout(() => look(text.trim() || MOODS[mood]), text.trim() ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [text, mood, look]);

  useEffect(() => {
    const stop = new AbortController();
    setStatus("loading");
    findGifs({ query, page, locale, signal: stop.signal })
      .then((found) => {
        setGifs((now) => {
          if (page === 1) return found.gifs;
          const known = new Set(now.map((gif) => gif.slug));
          return [...now, ...found.gifs.filter((gif) => !known.has(gif.slug))];
        });
        setMore(found.more);
        setStatus("ready");
      })
      .catch(() => {
        if (!stop.signal.aborted) setStatus("failed");
      });
    return () => stop.abort();
  }, [query, page, locale, attempt]);

  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setColumns(box.clientWidth > WIDE_PX ? 3 : 2));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const loadMore = () => {
    const box = scrollRef.current;
    if (!box || !more || status !== "ready") return;
    if (box.scrollHeight - box.scrollTop - box.clientHeight > 400) return;
    // Both at once, and not `now + 1`: else a page is asked for twice, and the first answer is thrown away.
    setStatus("loading");
    setPage(page + 1);
  };
  // A tall window can show the whole first page: then there is nothing to scroll.
  useEffect(loadMore);

  return (
    <section
      aria-label="GIF"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
      className={`absolute inset-0 z-40 flex flex-col gap-2.5 ${phone ? "bg-[#0a090c] px-1 pb-1 pt-1" : "animate-fade-in pt-1"}`}
    >
      <div className="flex shrink-0 items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] bg-white/[0.09] px-3.5 text-white/55 focus-within:bg-white/[0.12]">
          <LuSearch size={16} className="shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("search")}
            aria-label={t("search")}
            autoFocus={!phone}
            enterKeyHint="search"
            autoComplete="off"
            maxLength={80}
            className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/55 room:text-[15px]"
          />
          {text && (
            <button type="button" onClick={() => setText("")} aria-label={t("clear")} className="-me-2 flex h-9 w-9 shrink-0 items-center justify-center text-white/60 hover:text-white">
              <LuX size={15} />
            </button>
          )}
        </label>
        {phone && (
          <button type="button" onClick={onClose} aria-label={t("close")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.09] text-white">
            <LuX size={18} />
          </button>
        )}
      </div>

      {!text.trim() && (
        <div className="flex shrink-0 gap-1.5 overflow-x-auto scrollbar-hide [mask-image:linear-gradient(to_right,#000_88%,transparent)] rtl:[mask-image:linear-gradient(to_left,#000_88%,transparent)]">
          {(Object.keys(MOODS) as Mood[]).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setMood(name)}
              aria-pressed={mood === name}
              className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors last:me-8 ${
                mood === name ? "bg-white text-zinc-950" : "bg-white/[0.08] text-white/85 hover:bg-white/[0.14]"
              }`}
            >
              {t(name)}
            </button>
          ))}
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={loadMore}
        aria-busy={status === "loading"}
        className="min-h-0 flex-1 overflow-y-auto rounded-xl scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
      >
        {gifs.length > 0 ? (
          <div className="flex items-start gap-1.5">
            {inColumns(gifs, columns, (gif) => gif.height / gif.width).map((column, index) => (
              <div key={index} className="flex min-w-0 flex-1 flex-col gap-1.5">
                {column.map((gif) => (
                  <button
                    key={gif.slug}
                    type="button"
                    onClick={() => onPick(gif, query)}
                    aria-label={gif.title || "GIF"}
                    className="block w-full overflow-hidden rounded-xl bg-white/[0.07] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pink-300"
                    style={{ aspectRatio: `${gif.width} / ${gif.height}` }}
                  >
                    <picture>
                      <source media="(prefers-reduced-motion: reduce)" srcSet={gif.still} />
                      {/* Straight from KLIPY, see GifImage. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={gif.url} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
                    </picture>
                  </button>
                ))}
              </div>
            ))}
          </div>
        ) : status === "loading" ? (
          <div className="flex animate-pulse items-start gap-1.5" aria-hidden="true">
            {inColumns(LOADING_SHAPES, columns, (height) => height).map((column, index) => (
              <div key={index} className="flex min-w-0 flex-1 flex-col gap-1.5">
                {column.map((height, row) => (
                  <div key={row} className="w-full rounded-xl bg-white/[0.07]" style={{ aspectRatio: `1 / ${height}` }} />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div role="status" className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-sm text-white/70">
            <LuSearch size={24} className="text-white/45" aria-hidden="true" />
            <p className="max-w-full [overflow-wrap:anywhere]">{status === "failed" ? t("failed") : t("nothing", { query: text.trim() || t(mood) })}</p>
            {status === "failed" && (
              <button type="button" onClick={() => setAttempt((now) => now + 1)} className="h-10 rounded-full bg-white/10 px-5 font-semibold text-white hover:bg-white/15">
                {t("tryAgain")}
              </button>
            )}
          </div>
        )}
      </div>

      <p dir="ltr" className="shrink-0 text-center text-[11px] text-white/55">
        Powered by <b className="font-bold text-white/90">KLIPY</b>
      </p>
    </section>
  );
};
