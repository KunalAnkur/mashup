"use client";

import { useEffect, useRef, useState } from "react";
import { useGetUrlMetadataMutation, type UrlMetadataResponseItem } from "@/lib/store/api/urlApi";
import type { AddedUrl } from "@/types/ModalTypes/addedUrlTypes";
import { detectPlatform } from "@/types/ModalTypes/urlUtils";

export type SharedLink = AddedUrl & { id: string; loading?: boolean };

const STORAGE_KEY = "addedUrls";
/** Guardian gives a site 10 seconds to answer. After that the link goes in without a title. */
const LOOKUP_TIMEOUT_MS = 12000;

const readStored = (): SharedLink[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return (stored as AddedUrl[])
      .filter((link) => typeof link?.url === "string")
      .map(({ url, platformId, metadata }) => ({ id: crypto.randomUUID(), url, platformId, metadata }));
  } catch {
    return [];
  }
};

/** A playlist somebody made. YouTube's own mixes ("RD…") never end, so those add one video. */
const isPlaylistUrl = (url: string) => {
  const list = new URL(url).searchParams.get("list");
  return !!list && !list.startsWith("RD");
};

/** Guardian can answer with a whole playlist it remembers for this video: keep only the video. */
const onlyThisVideo = (url: string, items: UrlMetadataResponseItem[]) => {
  const { searchParams, pathname } = new URL(url);
  const videoId = searchParams.get("v") ?? pathname.split("/").filter(Boolean).pop() ?? "";
  return items.filter((item) => item.url.includes(videoId)).concat(items).slice(0, 1);
};

/**
 * The links on /sync, kept in this browser. `links` is null until the stored ones are read.
 * With `remember` off (the room's window) they start empty and are gone when it closes.
 */
export const useSharedLinks = (remember = true) => {
  const [getUrlMetadata] = useGetUrlMetadataMutation();
  const [links, setLinks] = useState<SharedLink[] | null>(remember ? null : []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const linksRef = useRef(links);

  useEffect(() => {
    if (remember) setLinks(readStored());
  }, [remember]);

  useEffect(() => {
    linksRef.current = links;
    if (!links || !remember) return;
    const stored = links.filter((l) => !l.loading).map(({ url, platformId, metadata }) => ({ url, platformId, metadata }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Private mode: they are only gone after a refresh.
    }
  }, [links, remember]);

  const lookUp = async (url: string): Promise<UrlMetadataResponseItem[]> => {
    const request = getUrlMetadata(url);
    const timer = setTimeout(() => request.abort(), LOOKUP_TIMEOUT_MS);
    try {
      const items = await request.unwrap();
      return isPlaylistUrl(url) ? items : onlyThisVideo(url, items);
    } catch {
      // The player does not need the title: a link without one still plays.
      return [];
    } finally {
      clearTimeout(timer);
    }
  };

  const addLink = async (url: string) => {
    const known = links?.find((l) => l.url === url);
    if (known) {
      setSelectedId(known.id);
      return;
    }
    const id = crypto.randomUUID();
    setLinks((current) => [...(current ?? []), { id, url, platformId: detectPlatform(url), loading: true }]);
    if (!links?.length) setSelectedId(id);

    const items = await lookUp(url);
    // youtu.be/… and youtube.com/watch?v=… are the same video: show the one already there.
    const twin = items.length === 1 && linksRef.current?.find((l) => l.id !== id && l.url === items[0].url);
    if (twin) setSelectedId(twin.id);
    setLinks((current) => {
      const at = current?.findIndex((l) => l.id === id) ?? -1;
      // Removed while it was loading.
      if (!current || at < 0) return current;
      const seen = new Set(current.filter((l) => l.id !== id).map((l) => l.url));
      const added: SharedLink[] = [];
      for (const item of items.length > 0 ? items : [{ url } as UrlMetadataResponseItem]) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        added.push({
          id: added.length === 0 ? id : crypto.randomUUID(),
          url: item.url,
          platformId: detectPlatform(item.url),
          metadata: {
            title: item.title || undefined,
            description: item.description || undefined,
            thumbnail: item.thumbnail || undefined,
            author: item.author || item.siteName || undefined,
          },
        });
      }
      return [...current.slice(0, at), ...added, ...current.slice(at + 1)];
    });
  };

  const removeLink = (id: string) => setLinks((current) => current?.filter((l) => l.id !== id) ?? null);

  return {
    links,
    selected: links?.find((l) => l.id === selectedId) ?? links?.[0] ?? null,
    selectLink: setSelectedId,
    addLink,
    removeLink,
  };
};
