import ReactPlayer from "react-player";
import { platforms } from "@/constants/urlPlatforms";
import { Platform } from "@/types/ModalTypes/urlPlatformTypes";

/**
 * Normalizes certain URLs into forms that ReactPlayer can actually play.
 * Example: Wistia "watch" URLs -> Wistia embed URL using wmediaid.
 */
export const normalizeUrlForPlayer = (url: string): string => {
  try {
    const urlObj = new URL(url.startsWith("http") ? url : `https://${url}`);
    const hostname = urlObj.hostname.toLowerCase();

    // Wistia "watch" pages, e.g.
    // https://wistia.com/watch/video-strategy?wmediaid=ab9q6dsg3r
    // ReactPlayer expects: https://fast.wistia.net/embed/iframe/ab9q6dsg3r
    if (hostname.includes("wistia.com") && urlObj.pathname.startsWith("/watch")) {
      const mediaId = urlObj.searchParams.get("wmediaid");
      if (mediaId) {
        return `https://fast.wistia.net/embed/iframe/${mediaId}`;
      }
    }

    return url;
  } catch {
    return url;
  }
};

export const detectPlatform = (url: string): string => {
  for (const platform of platforms) {
    if (
      platform.urlPatterns.length > 0 &&
      platform.urlPatterns.some((pattern) => pattern.test(url))
    ) {
      return platform.id;
    }
  }
  return "custom";
};

/** Whether the room's player knows how to play this link. */
export const canPlayUrl = (url: string): boolean => ReactPlayer.canPlay(normalizeUrlForPlayer(url));

/**
 * The first link in whatever was pasted: phones often share "Look at this https://…", and
 * people type "youtube.com/…" without the https. Null when there is none.
 */
export const findUrl = (text: string): string | null => {
  const found = text.match(/https?:\/\/[^\s<>"]+/i)?.[0] ?? text.match(/[^\s<>"/]+\.[a-z]{2,}(?:[/?][^\s<>"]*)?/i)?.[0];
  if (!found) return null;
  const trimmed = found.replace(/[.,;:!?)\]'"]+$/, "");
  const url = /^https?:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return URL.canParse(url) ? normalizeUrlForPlayer(url) : null;
};

/** What to call a link that came without a title: the file's name, or the address itself. */
export const urlName = (url: string): string => {
  try {
    const { hostname, pathname } = new URL(url);
    const file = decodeURIComponent(pathname.split("/").pop() ?? "").match(/^(.+)\.[a-z0-9]{2,5}$/i);
    return file ? file[1] : hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "");
  } catch {
    return url;
  }
};

export const getUrlDisplayName = (url: string): string => {
  try {
    const urlObj = new URL(url.startsWith("http") ? url : `https://${url}`);
    return (
      urlObj.hostname +
      urlObj.pathname.slice(0, 15) +
      (urlObj.pathname.length > 15 ? "..." : "")
    );
  } catch {
    return url.slice(0, 25) + (url.length > 25 ? "..." : "");
  }
};

export const getPlatformById = (id: string): Platform | undefined =>
  platforms.find((p) => p.id === id);

/** The platform's name; a link from anywhere else is named in the reader's language (`sync` messages). */
export const getPlatformName = (platform: Platform, tSync: (key: string) => string): string =>
  platform.id === "custom" ? tSync("otherLink") : platform.name;

export const getPlatformByLink = (link: string): Platform | null =>
  platforms.find((p) => p.urlPatterns.some((pattern) => pattern.test(link))) || null;