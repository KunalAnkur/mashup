"use client";

import { useEffect, useState } from "react";
import { LuListPlus, LuSearch, LuX } from "react-icons/lu";

import { useTranslations } from "@/i18n/I18nProvider";
import {
  useGetCategoriesQuery,
  useGetTrendingQuery,
  useSearchVideosQuery,
  type YouTubeVideoCard,
} from "@/lib/store/api/youtubeApi";
import { VideoCard } from "./VideoCard";
import {
  appStreamScreenPrimaryButtonClass,
  roomContentChipClass,
  roomContentQueueBarClass,
  roomContentSearchClass,
  roomContentVideoGridClass,
  ytChipActiveClass,
} from "@/components/UI/classTokens";

/** Typing must not fire a search per keystroke at 101 quota units each. */
const SEARCH_DEBOUNCE_MS = 600;
const SKELETON_COUNT = 9;

interface YouTubeBrowserProps {
  /** In the order they were picked: that is the order they will play in. Held by the window. */
  queue: YouTubeVideoCard[];
  onQueueChange: (queue: YouTubeVideoCard[]) => void;
  confirmLabel: string;
  onConfirm: (videos: YouTubeVideoCard[]) => void;
}

/** Trending, categories and search inside the room's "Change content" window. /youtube has its own. */
export function YouTubeBrowser({ queue, onQueueChange, confirmLabel, onConfirm }: YouTubeBrowserProps) {
  const t = useTranslations("youtube");
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQuery(draft.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  const { data: categories } = useGetCategoriesQuery();
  // Skipped while searching, so going back to browsing is instant from RTK Query's own cache.
  const trending = useGetTrendingQuery({ categoryId }, { skip: query.length > 0 });
  const search = useSearchVideosQuery({ q: query }, { skip: query.length === 0 });
  const active = query ? search : trending;
  const videos = active.data?.items ?? [];
  const chips = [{ id: "", title: t("all") }, ...(categories ?? [])];

  const toggle = (video: YouTubeVideoCard) =>
    onQueueChange(
      queue.some((item) => item.videoId === video.videoId)
        ? queue.filter((item) => item.videoId !== video.videoId)
        : [...queue, video]
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 lg:px-7 lg:pt-[23px]">
        <div className={roomContentSearchClass}>
          <LuSearch aria-hidden className="shrink-0 text-lg" />
          <input
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-base text-dashText placeholder:text-dashTextDim focus:outline-none lg:text-[15px] [&::-webkit-search-cancel-button]:hidden"
          />
          {draft && (
            <button
              type="button"
              onClick={() => setDraft("")}
              aria-label={t("clearSearch")}
              className="-me-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:text-dashText"
            >
              <LuX />
            </button>
          )}
        </div>
        {/* YouTube's own search has no categories, so they only filter what is trending. */}
        {!query && chips.length > 1 && (
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-3.5 [scrollbar-width:none] lg:-mx-7 lg:px-7 lg:pb-[18px]">
            {chips.map((chip) => (
              <button
                key={chip.id || "all"}
                type="button"
                aria-pressed={categoryId === chip.id}
                onClick={() => setCategoryId(chip.id)}
                className={`${roomContentChipClass} ${
                  categoryId === chip.id ? ytChipActiveClass : "bg-white/[0.075] text-dashText hover:bg-white/[0.12]"
                }`}
              >
                {chip.title}
              </button>
            ))}
          </div>
        )}
        {query && <div className="h-4" />}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 [scrollbar-width:none] lg:px-7">
        {active.isFetching ? (
          <div className={roomContentVideoGridClass}>
            {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-video w-full rounded-[16px] bg-white/[0.05]" />
                <div className="mt-2.5 h-3 w-4/5 rounded bg-white/[0.05]" />
                <div className="mt-2 h-3 w-1/2 rounded bg-white/[0.05]" />
              </div>
            ))}
          </div>
        ) : active.isError || videos.length === 0 ? (
          <p className="px-4 py-16 text-center text-[15px] text-dashTextDim">
            {active.isError
              ? // 429 is the shared daily search budget running out, not YouTube being down.
                (active.error as { status?: number })?.status === 429
                ? t("searchUnavailable")
                : t("loadFailed")
              : query
                ? t("noResults", { query })
                : t("empty")}
          </p>
        ) : (
          <div className={roomContentVideoGridClass}>
            {videos.map((video) => (
              <VideoCard
                key={video.videoId}
                compact
                video={video}
                onToggle={toggle}
                position={queue.findIndex((item) => item.videoId === video.videoId) + 1}
              />
            ))}
          </div>
        )}
      </div>

      {queue.length > 0 && (
        <div className={roomContentQueueBarClass}>
          <ul className="flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none]">
            {queue.map((video) => (
              <li key={video.videoId} className="shrink-0">
                <button
                  type="button"
                  onClick={() => toggle(video)}
                  aria-label={t("removeFromQueue", { title: video.title })}
                  title={t("removeFromQueue", { title: video.title })}
                  className="group/thumb relative block h-[46px] w-[46px] overflow-hidden rounded-dashSm lg:h-[38px] lg:w-[58px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={video.thumbnail} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-white opacity-0 transition-opacity group-hover/thumb:opacity-100 group-focus-visible/thumb:opacity-100">
                    <LuX />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <span className="hidden shrink-0 text-[15px] text-dashTextDim md:block">{t("queueCount", { count: queue.length })}</span>
          <button
            type="button"
            onClick={() => onConfirm(queue)}
            className={`${appStreamScreenPrimaryButtonClass} ms-auto !h-[50px] shrink-0 !px-5 lg:!h-12`}
          >
            <LuListPlus className="shrink-0 text-lg" />
            {confirmLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export default YouTubeBrowser;
