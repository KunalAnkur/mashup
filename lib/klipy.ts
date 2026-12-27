/**
 * GIFs from KLIPY (https://docs.klipy.com). Everything that knows about KLIPY is in this file.
 *
 * Their rules: the browser asks them directly, never through our server; their picture addresses are
 * used as they are, never copied; results stay in their order; the search field says "Search KLIPY".
 */
import type { ChatGif } from "@/types/chatTypes";

const KEY = process.env.NEXT_PUBLIC_KLIPY_KEY;
const PER_PAGE = 24;

/** Without a key there is no GIF button. */
export const gifsAvailable = Boolean(KEY);

const COUNTRY: Record<string, string> = { en: "US", tr: "TR", es: "ES", pt: "BR", fr: "FR", de: "DE", id: "ID", ar: "SA" };

interface KlipyPicture {
  url?: string;
  width?: number;
  height?: number;
}

interface KlipyItem {
  slug?: string;
  title?: string;
  file?: { sm?: { webp?: KlipyPicture; gif?: KlipyPicture; jpg?: KlipyPicture } };
}

const toGif = ({ slug, title, file }: KlipyItem): ChatGif[] => {
  const moving = file?.sm?.webp ?? file?.sm?.gif;
  const still = file?.sm?.jpg?.url;
  if (!slug || !still || !moving?.url || !moving.width || !moving.height) return [];
  return [{ url: moving.url, still, width: Math.round(moving.width), height: Math.round(moving.height), title: title ?? "", slug }];
};

/** Popular GIFs, or the ones for `query`. Throws when KLIPY cannot be reached or says no. */
export async function findGifs({ query, page, locale, signal }: { query: string; page: number; locale: string; signal: AbortSignal }) {
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(PER_PAGE),
    locale: `${locale}_${COUNTRY[locale] ?? "US"}`,
    content_filter: "high",
    format_filter: "webp,gif,jpg",
  });
  if (query) params.set("q", query);
  const response = await fetch(`https://api.klipy.com/api/v1/${KEY}/gifs/${query ? "search" : "trending"}?${params}`, { signal });
  const body = await response.json();
  if (!response.ok || !body?.result) throw new Error(`KLIPY ${response.status}`);
  return { gifs: ((body.data?.data ?? []) as KlipyItem[]).flatMap(toGif), more: Boolean(body.data?.has_next) };
}

/** Nobody waits for the answer, and a chat works without it. */
const tell = (path: "share" | "report", slug: string, body: Record<string, string>) => {
  if (!KEY) return;
  fetch(`https://api.klipy.com/api/v1/${KEY}/gifs/${path}/${encodeURIComponent(slug)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {});
};

/** Tells KLIPY which GIF was sent, so that their search gets better. */
export const gifShared = (gif: ChatGif, query: string) => tell("share", gif.slug, { q: query });
export const reportGif = (gif: ChatGif) => tell("report", gif.slug, { reason: "offensive" });
