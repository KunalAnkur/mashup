"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useDispatch } from "react-redux";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import { useDropdownDismiss } from "@/components/UI/useDropdownDismiss";
import { useFileContext } from "@/context/FileContext";
import { setPlaylist, setRefers } from "@/lib/store/slices/roomSlice";
import { useGetUrlMetadataMutation } from "@/lib/store/api/urlApi";
import {
  ourSpaceErrorType,
  useAddWatchlistItemMutation,
  useGetWatchlistQuery,
  useMarkWatchlistItemWatchedMutation,
  usePickWatchlistItemMutation,
  useRemoveWatchlistItemMutation,
  useUpdateWatchlistItemMutation,
  type OurSpaceMember,
  type WatchlistItem,
  type WatchlistPage,
  type WatchlistSource,
} from "@/lib/store/api/ourSpaceApi";
import { ACCEPTED_FILE_TYPES } from "@/types/ModalTypes/acceptedFileTypes";
import type { Playlist } from "@/types/storeTypes";
import type { ExtendedFile } from "@/utils/filePersistence";
import { showError } from "@/utils/toast";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { usePhone } from "./OurSpaceTogether";
import { ourSpaceFontVars } from "./fonts";
import { firstName } from "./format";
import s from "./ourSpace.module.css";
import { trackOurSpace } from "@/lib/analytics";

/**
 * The watchlist (canvas f5): "Up next for us" on Our space, and its windows: See all (tabs),
 * Add a title (2 steps, also Edit), Pick for us and the empty start. On phones the list is a
 * full-height sheet and the others are sheets from the bottom. Watch now goes straight to a
 * room with the saved source ready: a link loads, a file asks for the file, screen share opens
 * the screen picker.
 */

export type WatchlistView =
  /** `highlight` rings a title; `fresh` adds NEW (opened from the bell). */
  | { kind: "list"; highlight?: string | null; fresh?: boolean }
  | { kind: "add"; from: "list" | null }
  | { kind: "edit"; item: WatchlistItem; step: 1 | 2; from: "list" | null }
  | { kind: "pick"; from: "list" | null };

// ── Small pieces ─────────────────────────────────────────────────────────────

export function Ic({ size = 16, children, className = "" }: { size?: number; children: ReactNode; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

const PLAY = <path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none" />;
export const PLUS = <path d="M12 5v14M5 12h14" />;
export const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;
const DICE = (
  <>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
    <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </>
);
const DOTS = (
  <>
    <circle cx="5" cy="12" r="1.6" fill="currentColor" />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    <circle cx="19" cy="12" r="1.6" fill="currentColor" />
  </>
);
const YT = (
  <>
    <rect x="2.5" y="5" width="19" height="14" rx="4" />
    <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
  </>
);
const LINK = <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />;
const FILE = (
  <>
    <path d="M7 3h7l5 5v13H7z" />
    <path d="M14 3v5h5" />
    <path d="M10 13l4 2.5-4 2.5z" fill="currentColor" />
  </>
);
const SCREEN = (
  <>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </>
);
const LATER = (
  <>
    <path d="M12 8v5M12 16v.5" />
    <circle cx="12" cy="12" r="9" />
  </>
);
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" />;
const TICKET = (
  <>
    <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z" />
    <path d="M9 6v12" strokeDasharray="2 2" />
  </>
);
const EDIT = (
  <>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M14 6l4 4" />
  </>
);
const TRASH = <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />;
const LOCK = (
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>
);
const UNDO = <path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />;

const ART_COLOURS = ["#3d4a5c", "#5a4636", "#4d3a52", "#3c4a46"];
/** The list window's posters, when a title has no picture of its own. */
const POSTER_GRADIENTS = [
  "linear-gradient(160deg,#3a4a7a,#1d2440)",
  "linear-gradient(160deg,#c2410c,#7c2d12)",
  "linear-gradient(160deg,#0f766e,#134e4a)",
  "linear-gradient(160deg,#9d174d,#4a0d2a)",
  "linear-gradient(160deg,#6d28d9,#2e1065)",
  "linear-gradient(160deg,#a16207,#422006)",
];
const TILE_GRADIENTS = [
  "linear-gradient(165deg,#a3e635,#15803d 50%,#052e16)",
  "linear-gradient(165deg,#fda4af,#9d174d 55%,#1f0a14)",
  "linear-gradient(165deg,#c4b5fd,#5b21b6 55%,#120a24)",
  "linear-gradient(165deg,#fdba74,#c2410c 55%,#2a0f05)",
  "linear-gradient(165deg,#67e8f9,#155e75 55%,#04161c)",
  "linear-gradient(165deg,#fde68a,#b45309 55%,#1c0f02)",
  "linear-gradient(165deg,#38bdf8,#1e3a8a 55%,#0b1020)",
];

/** Same title, same colour, on every screen and for both partners. */
function pickOf<T>(list: T[], id: string): T {
  let sum = 0;
  for (const ch of id) sum = (sum * 31 + ch.charCodeAt(0)) >>> 0;
  return list[sum % list.length];
}

const initialOf = (title: string, locale: string) => (Array.from(title.trim())[0] ?? "?").toLocaleUpperCase(locale);

/** "vimeo.com/orbit-of-us" */
function shortUrl(url: string | null): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, "");
    return `${u.hostname.replace(/^www\./, "")}${path}${u.search}`;
  } catch {
    return url;
  }
}

const isLink = (type: WatchlistSource) => type === "url" || type === "youtube";

function useWho(me: OurSpaceMember, partner: OurSpaceMember) {
  return (userId: string | null) =>
    userId === me.id
      ? { mine: true, name: firstName(me.name), photo: me.photo_thumb_url || me.photo_url }
      : { mine: false, name: firstName(partner.name), photo: partner.photo_thumb_url || partner.photo_url };
}

export function Art({ item, width, height, radius = 8 }: { item: WatchlistItem; width: number; height: number; radius?: number }) {
  const locale = useLocale();
  if (item.thumbnail_url) {
    return (
      <div
        className={s.wlArt}
        style={{ width, height, borderRadius: radius, backgroundImage: `url(${JSON.stringify(item.thumbnail_url)})` }}
        aria-hidden="true"
      >
        {/* No badge on a tiny tile (the name suggestions in the room): it would cover the picture. */}
        {width >= 40 && (
          <span className={s.wlBadge}>
            <Ic size={12}>{item.source_type === "youtube" ? YT : LINK}</Ic>
          </span>
        )}
      </div>
    );
  }
  return (
    <div className={s.wlArt} style={{ width, height, borderRadius: radius, background: pickOf(ART_COLOURS, item.id) }} aria-hidden="true">
      <span className={s.wlIni} style={width > 100 ? { fontSize: 56 } : width < 40 ? { fontSize: Math.round(width / 2) } : undefined}>
        {initialOf(item.title, locale)}
      </span>
    </div>
  );
}

// ── Watch now ────────────────────────────────────────────────────────────────

/**
 * Opens a room with the saved source, the way /sync, /stream and /stream/screen do: the
 * playlist goes in the store and AuthGuard makes the room (see its hand-off routes).
 * A file is asked for again: browsers never let a page reopen a file by its name.
 */
export function useWatchNow() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { files, setFiles, getThumbnail } = useFileContext();

  return useCallback(
    (item: WatchlistItem) => {
      if (isLink(item.source_type) && item.url) {
        const entry: Playlist = {
          id: crypto.randomUUID(),
          type: "sync",
          source: "url",
          link: item.url,
          selected: true,
          onlyAudio: false,
          metadata: { title: item.title, ...(item.thumbnail_url ? { thumbnail: item.thumbnail_url } : {}) },
        };
        dispatch(setPlaylist([entry]));
        dispatch(setRefers({ refer: true }));
        trackOurSpace("our_space_watch_started", { via: "title", source: item.source_type });
        return true;
      }
      if (item.source_type === "screen") {
        trackOurSpace("our_space_watch_started", { via: "title", source: "screen" });
        router.push("/stream/screen");
        return true;
      }
      if (item.source_type === "file") {
        // Must run inside the click, or the browser blocks the file window.
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ACCEPTED_FILE_TYPES;
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return;
          const picked = {
            id: crypto.randomUUID(),
            selected: true,
            onlyAudio: file.type.startsWith("audio/"),
            file,
          } as ExtendedFile;
          await setFiles([...files.map((f) => ({ ...f, selected: false }) as ExtendedFile), picked]);
          dispatch(
            setPlaylist([
              {
                id: picked.id,
                type: "stream",
                source: "file",
                link: file.name,
                selected: true,
                onlyAudio: picked.onlyAudio,
                metadata: { title: item.title, description: file.name, thumbnail: getThumbnail(file) ?? null, author: file.name },
              },
            ]),
          );
          dispatch(setRefers({ refer: true }));
          trackOurSpace("our_space_watch_started", { via: "title", source: "file" });
        };
        input.click();
        return true;
      }
      return false;
    },
    [dispatch, router, files, setFiles, getThumbnail],
  );
}

// ── "Up next for us" on the page ─────────────────────────────────────────────

export function UpNext({
  page,
  me,
  partner,
  onOpen,
  onMovieNight,
}: {
  page: WatchlistPage;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  onOpen: (view: WatchlistView) => void;
  /** "Make it movie night" in a tile's ⋯ menu. */
  onMovieNight?: (item: WatchlistItem) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const who = useWho(me, partner);
  const watchNow = useWatchNow();
  const rowRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false, pages: 1, page: 0 });
  // The ⋯ menu lives on <body>: the tile clips its overflow and the row scrolls sideways.
  const [menu, setMenu] = useState<{ item: WatchlistItem; at: DOMRect } | null>(null);
  const [menuPos, setMenuPos] = useState<CSSProperties>({ visibility: "hidden" });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [removed, setRemoved] = useState<WatchlistItem | null>(null);
  const clearRemoved = useCallback(() => setRemoved(null), []);
  const closeMenu = useCallback(() => setMenu(null), []);
  useDropdownDismiss({ isOpen: menu !== null, onClose: closeMenu, refs: [menuRef, triggerRef] });

  // Under the ⋯ button, or above it when there is no room below; always inside the screen.
  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return;
    const { width, height } = menuRef.current.getBoundingClientRect();
    const below = menu.at.bottom + 8;
    const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, menu.at.top - height - 8);
    const left = Math.min(Math.max(8, menu.at.left + menu.at.width / 2 - width / 2), window.innerWidth - width - 8);
    setMenuPos({ top, left });
  }, [menu]);

  // The page or the row moving would leave the menu floating away from its tile.
  useEffect(() => {
    if (!menu) return;
    const row = rowRef.current;
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);
    row?.addEventListener("scroll", closeMenu);
    return () => {
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
      row?.removeEventListener("scroll", closeMenu);
    };
  }, [menu, closeMenu]);

  // A title with nothing to play yet opens its source step instead.
  const start = (item: WatchlistItem) => {
    if (item.source_type === "none") onOpen({ kind: "edit", item, step: 2, from: null });
    else watchNow(item);
  };

  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    // In right-to-left pages scrollLeft runs negative; the distance from the start is what counts.
    const from = Math.abs(el.scrollLeft);
    const room = el.scrollWidth - el.clientWidth;
    setEdge({
      start: from <= 2,
      end: from >= room - 2,
      pages: Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth)),
      page: room > 0 ? Math.round((from / room) * (Math.ceil(el.scrollWidth / el.clientWidth) - 1)) : 0,
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, page.items.length]);

  const scrollBy = (dir: 1 | -1) => {
    const el = rowRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const sub = (item: WatchlistItem) => {
    if (item.source_type === "youtube") return t("youtubeLink");
    const person = who(item.added_by);
    return person.mine ? t("addedByYou") : t("addedByPartner", { name: person.name });
  };

  return (
    <section className="flex flex-col gap-3.5" aria-label={t("title")}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.h2} m-0 min-w-0 leading-tight max-sm:!text-[20px]`}>
          {t("title")}
          <span className="font-parkinsans text-[14px] font-normal text-[#a39da7] max-sm:hidden"> · {page.counts.active}</span>
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className={`${s.pill} !bg-transparent !px-1.5 !text-[#f6f4f2] !shadow-none max-sm:!h-9 max-sm:!text-[13px]`}
            onClick={() => onOpen({ kind: "list" })}
          >
            {t("seeAll")}
          </button>
          {page.counts.ready >= 2 ? (
            <button type="button" className={`${s.pill} max-sm:!h-9 max-sm:!px-3 max-sm:!text-[13px]`} onClick={() => onOpen({ kind: "pick", from: null })}>
              <Ic size={16}>{DICE}</Ic>
              {t("pick")}
            </button>
          ) : null}
          <button type="button" className={`${s.arw} max-sm:!hidden`} aria-label={t("prev")} disabled={edge.start} onClick={() => scrollBy(-1)}>
            <Ic size={18} className="rtl:-scale-x-100">
              <path d="M15 5l-7 7 7 7" />
            </Ic>
          </button>
          <button type="button" className={`${s.arw} max-sm:!hidden`} aria-label={t("next")} disabled={edge.end} onClick={() => scrollBy(1)}>
            <Ic size={18} className="rtl:-scale-x-100">
              <path d="M9 5l7 7-7 7" />
            </Ic>
          </button>
        </div>
      </div>
      <div ref={rowRef} className={`${s.scrollRow} ${s.rowFade} snap-x snap-mandatory pb-2.5 pt-1 max-sm:!gap-3`} role="list" onScroll={measure}>
        <button
          type="button"
          role="listitem"
          className={`${s.addTile} snap-start cursor-pointer max-sm:!basis-[120px] max-sm:!rounded-2xl max-sm:!text-xs`}
          onClick={() => onOpen({ kind: "add", from: null })}
        >
          <span className={`${s.plusCircle} max-sm:!h-10 max-sm:!w-10`}>
            <Ic size={22}>{PLUS}</Ic>
          </span>
          {t("add")}
        </button>
        {page.items.map((item, index) => (
          // Hover (a tap on phones, which focuses the tile) shows its buttons; only See all opens the list.
          <div
            key={item.id}
            role="listitem"
            tabIndex={-1}
            aria-label={item.title}
            className={`${s.tile} snap-start outline-none max-sm:!basis-[120px] max-sm:!rounded-2xl`}
            // By place in the row, so neighbours never share a colour.
            style={{ background: TILE_GRADIENTS[index % TILE_GRADIENTS.length] }}
          >
            <span className={`${s.tileText} max-sm:!p-2.5`}>
              <b className={`${s.serif} line-clamp-3 text-[19px] leading-[1.1] max-sm:!text-[15px]`}>
                <bdi>{item.title}</bdi>
              </b>
              <span className="text-xs text-white/[.82] max-sm:!text-[10px]">{sub(item)}</span>
            </span>
            <div className={s.tileOver}>
              <button type="button" className={s.shPlay} onClick={() => start(item)}>
                {item.source_type === "none" ? null : <Ic size={14}>{PLAY}</Ic>}
                {item.source_type === "none" ? t("addSource") : t("watchNow")}
              </button>
              <button
                type="button"
                className={s.shDots}
                aria-label={`${t("more")} · ${item.title}`}
                aria-haspopup="menu"
                aria-expanded={menu?.item.id === item.id}
                onClick={(e) => {
                  if (menu?.item.id === item.id) return setMenu(null);
                  triggerRef.current = e.currentTarget;
                  setMenuPos({ visibility: "hidden" });
                  setMenu({ item, at: e.currentTarget.getBoundingClientRect() });
                }}
              >
                <Ic size={18}>{DOTS}</Ic>
              </button>
            </div>
          </div>
        ))}
      </div>
      {edge.pages > 1 ? (
        <div aria-hidden="true" className="flex justify-center gap-1.5 max-sm:hidden">
          {Array.from({ length: edge.pages }, (_, i) => (
            <span
              key={i}
              className="h-1.5 rounded-[3px]"
              style={{ width: i === edge.page ? 22 : 6, background: i === edge.page ? "#f472b6" : "rgba(255,255,255,.2)" }}
            />
          ))}
        </div>
      ) : null}
      {menu
        ? createPortal(
            <div className={`${s.w2} ${ourSpaceFontVars}`}>
              <TitleMenu
                ref={menuRef}
                item={menu.item}
                style={{ position: "fixed", width: 230, zIndex: 60, ...menuPos }}
                onClose={closeMenu}
                onWatch={() => start(menu.item)}
                onMovieNight={onMovieNight ? () => onMovieNight(menu.item) : undefined}
                onEdit={() => onOpen({ kind: "edit", item: menu.item, step: 1, from: null })}
                onRemoved={setRemoved}
              />
            </div>,
            document.body,
          )
        : null}
      {removed ? <RemovedToast item={removed} onDone={clearRemoved} /> : null}
    </section>
  );
}

// ── The windows ──────────────────────────────────────────────────────────────

export function WatchlistWindow({
  view,
  onChange,
  me,
  partner,
  onMovieNight,
}: {
  view: WatchlistView | null;
  onChange: (view: WatchlistView | null) => void;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  /** "Make it movie night" in a title's ⋯ menu: the plan window with that title chosen. */
  onMovieNight?: (item: WatchlistItem) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const phone = usePhone();
  const { data: active } = useGetWatchlistQuery("active", { skip: view === null });
  const empty = Boolean(active && active.counts.active === 0 && active.counts.watched === 0);
  const [addStep, setAddStep] = useState<1 | 2>(1);
  // Kept here, not in the list: removing the last title turns the list into the empty window,
  // and Undo has to outlive that (and the window closing).
  const [removed, setRemoved] = useState<WatchlistItem | null>(null);
  const clearRemoved = useCallback(() => setRemoved(null), []);

  const kind = view === null ? null : view.kind === "list" && empty ? "empty" : view.kind;
  const step = view?.kind === "edit" ? view.step : addStep;
  useEffect(() => {
    if (view?.kind === "add") setAddStep(1);
  }, [view?.kind]);

  const width =
    kind === "list" ? "sm:max-w-[1040px]" : kind === "pick" ? "sm:max-w-[460px]" : kind === "empty" ? "sm:max-w-[520px]" : step === 1 ? "sm:max-w-[440px]" : "sm:max-w-[520px]";
  const top = kind === "add" || kind === "edit" ? "sm:!pt-[110px]" : "sm:!pt-[70px]";
  const label = kind === "list" || kind === "empty" ? t("title") : kind === "pick" ? t("pick") : view?.kind === "edit" ? t("edit") : t("add");

  return (
    <>
      <Modal
        open={view !== null}
        onClose={() => onChange(null)}
        ariaLabel={label}
        overlayClassName={`!items-start !bg-[rgba(6,5,8,.72)] !backdrop-blur-[3px] ${top} max-sm:!items-end max-sm:!p-0`}
        panelClassName={`${ourSpaceFontVars} ${s.w2} ${width} max-sm:!max-w-none`}
      >
        {view?.kind === "list" && !empty ? (
          <ListView
            highlight={view.highlight ?? null}
            fresh={Boolean(view.fresh)}
            me={me}
            partner={partner}
            phone={phone}
            onChange={onChange}
            onMovieNight={onMovieNight}
            onRemoved={setRemoved}
          />
        ) : null}
        {view?.kind === "list" && empty ? <EmptyView phone={phone} onAdd={() => onChange({ kind: "add", from: "list" })} /> : null}
        {view?.kind === "add" ? (
          <AddView key="add" mode="add" from={view.from} step={addStep} onStep={setAddStep} phone={phone} onChange={onChange} />
        ) : null}
        {view?.kind === "edit" ? (
          <AddView
            key={`edit-${view.item.id}`}
            mode="edit"
            item={view.item}
            from={view.from}
            step={view.step}
            onStep={(next) => onChange({ ...view, step: next })}
            phone={phone}
            onChange={onChange}
          />
        ) : null}
        {view?.kind === "pick" ? <PickView from={view.from} me={me} partner={partner} phone={phone} onChange={onChange} /> : null}
      </Modal>
      {removed ? <RemovedToast item={removed} onDone={clearRemoved} /> : null}
    </>
  );
}

/** A phone sheet's frame: grab bar, rounded top, from the bottom. */
export const sheet = (phone: boolean, full = false) =>
  phone
    ? `!rounded-b-none !rounded-t-[24px] ${full ? "h-[calc(100dvh-44px)]" : "!bg-[#16131a] !shadow-none"}`
    : "";

function ListView({
  highlight,
  fresh,
  me,
  partner,
  phone,
  onChange,
  onMovieNight,
  onRemoved,
}: {
  highlight: string | null;
  fresh: boolean;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: WatchlistView | null) => void;
  onMovieNight?: (item: WatchlistItem) => void;
  onRemoved: (item: WatchlistItem) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const locale = useLocale();
  const who = useWho(me, partner);
  const watchNow = useWatchNow();
  const [tab, setTab] = useState<"all" | "ready" | "needs" | "watched">("all");
  const { data: active } = useGetWatchlistQuery("active");
  const { data: watched } = useGetWatchlistQuery("watched", { skip: tab !== "watched" });
  const [menu, setMenu] = useState<string | null>(null);
  const [menuUp, setMenuUp] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<HTMLDivElement>(null);

  const counts = active?.counts ?? { active: 0, ready: 0, needs_source: 0, watched: 0 };
  const items =
    tab === "watched"
      ? watched?.items ?? []
      : (active?.items ?? []).filter((i) =>
          tab === "ready" ? i.source_type !== "none" : tab === "needs" ? i.source_type === "none" : true,
        );

  // A title opened from the bell or a tile: bring it into view once.
  useEffect(() => {
    if (highlight && active) markedRef.current?.scrollIntoView({ block: "center" });
  }, [highlight, active]);

  // A menu that would be cut off at the bottom of the list opens above its row instead.
  useLayoutEffect(() => {
    setMenuUp(false);
    if (!menu) return;
    const box = menuRef.current?.getBoundingClientRect();
    const row = menuRef.current?.parentElement?.getBoundingClientRect();
    const list = listRef.current?.getBoundingClientRect();
    if (box && row && list && box.bottom > list.bottom && row.top - box.height >= list.top) setMenuUp(true);
  }, [menu]);

  // The ⋯ menu closes on any press outside it.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (!menuRef.current?.contains(target) && !target.closest(`[data-menu-for="${menu}"]`)) setMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menu]);

  const start = (item: WatchlistItem) => {
    if (item.source_type === "none") {
      onChange({ kind: "edit", item, step: 2, from: "list" });
      return;
    }
    onChange(null);
    watchNow(item);
  };

  const when = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    return d.toDateString() === now.toDateString()
      ? t("today")
      : new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(d);
  };

  const tabs: { id: typeof tab; label: string; count: number }[] = [
    { id: "all", label: t("tabAllShort"), count: counts.active },
    { id: "ready", label: t("chipReady"), count: counts.ready },
    { id: "needs", label: t("chipNeeds"), count: counts.needs_source },
    { id: "watched", label: t("chipWatched"), count: counts.watched },
  ];
  const columns = phone ? 2 : 5;

  const chip = (item: WatchlistItem) => {
    const icon = item.source_type === "youtube" ? null : item.source_type === "url" ? LINK : item.source_type === "file" ? FILE : SCREEN;
    const label =
      item.source_type === "youtube" ? t("srcYoutube") : item.source_type === "url" ? t("srcLink") : item.source_type === "file" ? t("srcFile") : t("chipScreen");
    return (
      <span className={s.shSrc}>
        {icon ? (
          <Ic size={14}>{icon}</Ic>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M10 8.5v7l6-3.5z" />
          </svg>
        )}
        <span className="truncate">{label}</span>
      </span>
    );
  };

  return (
    <div className={`${s.wlWin} ${s.shWin} ${sheet(phone, true)} sm:max-h-[min(860px,calc(100dvh-100px))]`}>
      {phone ? <div className={`${s.wlGrab} mb-1.5 mt-2.5`} /> : null}
      <div className="flex items-start justify-between gap-5 px-10 pb-[26px] pt-9 max-sm:!gap-3 max-sm:!px-4 max-sm:!pb-4 max-sm:!pt-2">
        <h2 className={`${s.wlH1} m-0 min-w-0 self-center text-[36px] leading-[1.1] max-sm:!text-[26px]`}>{t("title")}</h2>
        <button type="button" className={`${s.shX} max-sm:!h-10 max-sm:!w-10`} aria-label={t("close")} onClick={() => onChange(null)}>
          <Ic size={20}>{CLOSE}</Ic>
        </button>
      </div>

      <div className="flex items-center justify-between gap-4 px-10 pb-[26px] max-sm:!flex-col max-sm:!items-stretch max-sm:!gap-3 max-sm:!px-4 max-sm:!pb-4">
        <div role="tablist" aria-label={t("title")} className={`${s.shChips} max-sm:self-start`}>
          {tabs.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} className={s.shChip} onClick={() => setTab(x.id)}>
              {x.label} <b>{x.count}</b>
            </button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2.5">
          {counts.ready >= 2 ? (
            <button type="button" className={`${s.shGhost} max-sm:!h-9 max-sm:!px-3.5 max-sm:!text-[13px]`} onClick={() => onChange({ kind: "pick", from: "list" })}>
              <Ic size={18}>{DICE}</Ic>
              {t("pick")}
            </button>
          ) : null}
          {!phone ? (
            <button type="button" className={s.shCream} onClick={() => onChange({ kind: "add", from: "list" })}>
              <Ic size={18}>{PLUS}</Ic>
              {t("add")}
            </button>
          ) : null}
        </div>
      </div>

      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto px-10 pb-10 pt-1 max-sm:!px-4 max-sm:!pb-4">
        {items.length === 0 && (tab !== "all" || !active) ? (
          <div className="py-14 text-center text-sm text-[var(--wl-dim)]">{active ? t("emptyTab") : <span className={s.spinner} />}</div>
        ) : null}
        <div className={s.shGrid} role="list">
          {items.map((item, index) => {
            const person = who(item.added_by);
            const marked = item.id === highlight;
            const needs = item.source_type === "none";
            const isWatched = item.status === "watched";
            const open = menu === item.id;
            // A menu in the last columns opens toward the window's middle, so it is never cut off.
            const toEnd = index % columns >= columns - (phone ? 1 : 2);
            const meta = isWatched && item.watched_at
              ? t("watchedOn", { date: when(item.watched_at) })
              : `${person.mine ? t("youAdded") : t("partnerAdded", { name: person.name })} · ${needs ? t("needsShort") : when(item.created_at)}`;
            return (
              <div key={item.id} role="listitem" ref={marked ? markedRef : undefined} className={`${s.shCard} ${open ? s.shOpen : ""}`}>
                <div
                  className={`${s.shPoster} ${needs ? s.shNeeds : item.thumbnail_url ? s.shPic : ""} ${marked ? s.shMarked : ""}`}
                  style={
                    needs
                      ? undefined
                      : item.thumbnail_url
                        ? {
                            backgroundImage: `url(${JSON.stringify(item.thumbnail_url)})`,
                            // YouTube's 4:3 stills carry black bands above and below the 16:9 picture.
                            ...(/ytimg\.com/.test(item.thumbnail_url) ? { backgroundSize: "auto 134%" } : {}),
                          }
                        : { background: pickOf(POSTER_GRADIENTS, item.id) }
                  }
                >
                  {phone ? (
                    <button
                      type="button"
                      className={s.shTap}
                      aria-label={`${item.title} · ${t("more")}`}
                      aria-haspopup="menu"
                      aria-expanded={open}
                      data-menu-for={item.id}
                      onClick={() => setMenu(open ? null : item.id)}
                    />
                  ) : null}
                  {!needs ? chip(item) : null}
                  <span className={`${s.shWho} pointer-events-none`}>
                    <OurSpaceAvatar name={person.name} photoUrl={person.photo} size={28} />
                  </span>
                  <span className={`${s.shNm} pointer-events-none`} style={needs ? { color: "#ede7f0" } : undefined}>
                    <bdi>{item.title}</bdi>
                  </span>
                  {needs ? (
                    <button
                      type="button"
                      className={`${s.shGhost} relative mt-3 self-start !h-9 !px-3.5 !text-[13px] max-sm:!h-8 max-sm:!px-3 max-sm:!text-xs`}
                      onClick={() => start(item)}
                    >
                      {t("addSource")}
                    </button>
                  ) : null}
                  {phone && !needs ? (
                    <button type="button" className={s.shRound} aria-label={`${t("watchNow")} · ${item.title}`} onClick={() => start(item)}>
                      <Ic size={13}>{PLAY}</Ic>
                    </button>
                  ) : null}
                  {!phone ? (
                    <div className={s.shOver} style={needs ? { background: "transparent", justifyContent: "flex-start", alignItems: "flex-end", padding: 12 } : undefined}>
                      {!needs ? (
                        <button type="button" className={s.shPlay} onClick={() => start(item)}>
                          <Ic size={14}>{PLAY}</Ic>
                          {t("watchNow")}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={s.shDots}
                        aria-label={`${t("more")} · ${item.title}`}
                        aria-haspopup="menu"
                        aria-expanded={open}
                        data-menu-for={item.id}
                        onClick={() => setMenu(open ? null : item.id)}
                      >
                        <Ic size={18}>{DOTS}</Ic>
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className={s.shMeta}>
                  <span className="truncate">
                    {meta}
                    {marked && fresh ? <span className={s.wlNew}>{t("newTag")}</span> : null}
                  </span>
                  {item.note ? (
                    <span className="line-clamp-2 italic text-[#8e8793]">
                      <bdi>{item.note}</bdi>
                    </span>
                  ) : null}
                </div>
                {open ? (
                  <TitleMenu
                    ref={menuRef}
                    item={item}
                    style={{
                      width: 230,
                      top: "58%",
                      insetInlineStart: toEnd ? "auto" : 8,
                      insetInlineEnd: toEnd ? 8 : "auto",
                      ...(menuUp ? { top: "auto", bottom: "calc(42% + 8px)" } : {}),
                    }}
                    onClose={() => setMenu(null)}
                    onWatch={() => start(item)}
                    onMovieNight={
                      onMovieNight
                        ? () => {
                            onChange(null);
                            onMovieNight(item);
                          }
                        : undefined
                    }
                    onEdit={() => onChange({ kind: "edit", item, step: 1, from: "list" })}
                    onRemoved={onRemoved}
                  />
                ) : null}
              </div>
            );
          })}
          {tab === "all" && active && !phone ? (
            <button type="button" role="listitem" className={s.shAdd} onClick={() => onChange({ kind: "add", from: "list" })}>
              <span className={s.shPlus}>
                <Ic size={22}>{PLUS}</Ic>
              </span>
              {t("addSomething")}
            </button>
          ) : null}
        </div>
      </div>
      {phone ? (
        <div className="shrink-0 px-4 pb-6 pt-3 shadow-[0_-1px_0_var(--wl-line)]">
          <button
            type="button"
            className={`${s.shCream} h-[50px] w-full justify-center`}
            onClick={() => onChange({ kind: "add", from: "list" })}
          >
            <Ic size={18}>{PLUS}</Ic>
            {t("add")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * A title's ⋯ menu, the same in the Up next row and in See all: Watch now, Make it movie night,
 * Mark as watched (Put back once watched), Edit, Remove (with Undo). Positioning is the caller's.
 */
function TitleMenu({
  ref,
  item,
  style,
  onClose,
  onWatch,
  onMovieNight,
  onEdit,
  onRemoved,
}: {
  ref: RefObject<HTMLDivElement>;
  item: WatchlistItem;
  style: CSSProperties;
  onClose: () => void;
  onWatch: () => void;
  onMovieNight?: () => void;
  onEdit: () => void;
  onRemoved: (item: WatchlistItem) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const tErr = useTranslations("ourSpace.errors");
  const [markWatched] = useMarkWatchlistItemWatchedMutation();
  const [update] = useUpdateWatchlistItemMutation();
  const [remove] = useRemoveWatchlistItemMutation();
  const needs = item.source_type === "none";
  const isWatched = item.status === "watched";
  // The ⋯ that opened the menu, read once as it opens (an effect would run again in Strict Mode,
  // after focus has already moved into the menu).
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  // Like any menu button: the first item takes focus (only drawn for the keyboard), and closing
  // with Esc or Tab gives it back to the ⋯ that opened it.
  // Waits while the row's menu is still being placed (hidden), since a hidden item can't take focus.
  const hidden = style.visibility === "hidden";
  useEffect(() => {
    if (!hidden) ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [hidden, ref]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => items[(i + items.length) % items.length]?.focus();
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") {
      // Esc closes only the menu, not the window it sits in.
      e.stopPropagation();
      onClose();
      opener?.focus();
    } else return;
    e.preventDefault();
  };

  const act = async (run: () => Promise<unknown>) => {
    onClose();
    try {
      await run();
    } catch (e) {
      showError(ourSpaceErrorType(e) === "ALREADY_ON_LIST" ? t("alreadyOnList") : tErr("generic"));
    }
  };
  const then = (run: () => void) => () => {
    onClose();
    run();
  };

  return (
    <div ref={ref} role="menu" className={s.wlMnu} style={style} onKeyDown={onKeyDown}>
      {!needs ? (
        <button type="button" role="menuitem" onClick={then(onWatch)}>
          <Ic>{PLAY}</Ic>
          {t("watchTogether")}
        </button>
      ) : null}
      {!isWatched && onMovieNight ? (
        <button type="button" role="menuitem" onClick={then(onMovieNight)}>
          <Ic>{TICKET}</Ic>
          {t("makeMovieNight")}
        </button>
      ) : null}
      {isWatched ? (
        <button type="button" role="menuitem" onClick={() => act(() => update({ id: item.id, status: "active" }).unwrap())}>
          <Ic>{UNDO}</Ic>
          {t("putBack")}
        </button>
      ) : (
        <button type="button" role="menuitem" onClick={() => act(() => markWatched(item.id).unwrap())}>
          <Ic>{CHECK}</Ic>
          {t("markWatched")}
        </button>
      )}
      <button type="button" role="menuitem" onClick={then(onEdit)}>
        <Ic>{EDIT}</Ic>
        {t("edit")}
      </button>
      <div className="mx-1.5 my-1 h-px bg-[var(--wl-line)]" />
      <button
        type="button"
        role="menuitem"
        style={{ color: "#f0a3b8" }}
        onClick={() =>
          act(async () => {
            await remove(item.id).unwrap();
            onRemoved(item);
          })
        }
      >
        <Ic>{TRASH}</Ic>
        {t("remove")}
      </button>
    </div>
  );
}

/** "Removed · Undo" for a few seconds: the list is shared, so one slip shouldn't cost you both a title. */
function RemovedToast({ item, onDone }: { item: WatchlistItem; onDone: () => void }) {
  const t = useTranslations("ourSpace.watchlist");
  const tErr = useTranslations("ourSpace.errors");
  const [update, { isLoading }] = useUpdateWatchlistItemMutation();
  useEffect(() => {
    const id = window.setTimeout(onDone, 6000);
    return () => window.clearTimeout(id);
  }, [item.id, onDone]);

  // On <body>, above the open window (same layer as the memories toast).
  return createPortal(
    <div className={`${s.amToast} ${ourSpaceFontVars}`} role="status">
      <Ic className="text-[#16a34a]">{CHECK}</Ic>
      <span className="min-w-0 truncate">{t("removedToast", { title: item.title })}</span>
      <button
        type="button"
        disabled={isLoading}
        onClick={async () => {
          try {
            await update({ id: item.id, status: "active" }).unwrap();
            onDone();
          } catch (e) {
            showError(ourSpaceErrorType(e) === "ALREADY_ON_LIST" ? t("alreadyOnList") : tErr("generic"));
          }
        }}
      >
        {t("undo")}
      </button>
    </div>,
    document.body,
  );
}

function EmptyView({ phone, onAdd }: { phone: boolean; onAdd: () => void }) {
  const t = useTranslations("ourSpace.watchlist");
  return (
    <div className={`${s.wlWin} ${sheet(phone)} items-center gap-3.5 px-8 py-9 text-center`}>
      {phone ? <div className={`${s.wlGrab} -mt-5 mb-2`} /> : null}
      <div className="flex gap-2.5" aria-hidden="true">
        {[-6, 0, 6].map((deg) => (
          <div
            key={deg}
            className="h-[86px] w-16 rounded-[9px] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.14)]"
            style={{ transform: `rotate(${deg}deg)` }}
          />
        ))}
      </div>
      <div className={`${s.wlH1} text-[26px]`}>{t("emptyTitle")}</div>
      <div className="text-sm leading-normal text-[var(--wl-dim)]">{t("emptyText")}</div>
      <button type="button" className={`${s.wlBtn} ${s.wlSolid} h-[46px]`} onClick={onAdd}>
        <Ic>{PLUS}</Ic>
        {t("emptyCta")}
      </button>
    </div>
  );
}

// ── Add a title (and Edit) ───────────────────────────────────────────────────

const looksLikeLink = (text: string) => /^(https?:\/\/|www\.|(m\.)?youtube\.com\/|youtu\.be\/)/i.test(text.trim());

/** "youtu.be/x" → "https://youtu.be/x"; null when it can't be a web address. */
export function toLink(text: string): string | null {
  const raw = text.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
}

/** The video's length, read in the browser. The file is never uploaded. */
function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = window.setTimeout(() => done(null), 4000);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(Number.isFinite(video.duration) ? Math.round(video.duration) : null);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    video.src = url;
  });
}

function AddView({
  mode,
  item,
  from,
  step,
  onStep,
  phone,
  onChange,
}: {
  mode: "add" | "edit";
  item?: WatchlistItem;
  from: "list" | null;
  step: 1 | 2;
  onStep: (step: 1 | 2) => void;
  phone: boolean;
  onChange: (view: WatchlistView | null) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const tErr = useTranslations("ourSpace.errors");
  const locale = useLocale();
  const [title, setTitle] = useState(item?.title ?? "");
  const [source, setSource] = useState<WatchlistSource | null>(item ? (item.source_type === "youtube" ? "url" : item.source_type) : null);
  const [link, setLink] = useState(item?.url ?? "");
  const [file, setFile] = useState<{ name: string; size: number | null; duration: number | null } | null>(
    item?.file_name ? { name: item.file_name, size: item.file_size, duration: item.duration_seconds } : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [lookup, { isLoading: looking }] = useGetUrlMetadataMutation();
  const [add, { isLoading: adding }] = useAddWatchlistItemMutation();
  const [update, { isLoading: saving }] = useUpdateWatchlistItemMutation();
  const busy = looking || adding || saving;
  const back = () => onChange(from === "list" ? { kind: "list" } : null);

  const next = async () => {
    const typed = title.trim();
    if (!typed) return;
    setError(null);
    // A pasted link: fill the name from the page and choose "Paste a link" for step 2.
    if (looksLikeLink(typed)) {
      const url = toLink(typed);
      if (url) {
        let name = "";
        try {
          const [meta] = await lookup(url).unwrap();
          name = meta?.title?.trim() ?? "";
          setLink(meta?.url || url);
        } catch {
          setLink(url);
        }
        setTitle(name || shortUrl(url));
        setSource("url");
      }
    }
    onStep(2);
  };

  const chooseFile = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPTED_FILE_TYPES;
    input.onchange = async () => {
      const picked = input.files?.[0];
      if (!picked) return;
      setFile({ name: picked.name, size: picked.size, duration: null });
      setSource("file");
      const duration = await readDuration(picked);
      setFile((f) => (f && f.name === picked.name ? { ...f, duration } : f));
    };
    input.click();
  };

  const submit = async () => {
    if (!source || busy) return;
    setError(null);
    const body: Parameters<typeof add>[0] = { title: title.trim(), source_type: source };
    if (source === "url") {
      const url = toLink(link);
      if (!url) {
        setError(t("badLink"));
        return;
      }
      body.url = url;
    }
    if (source === "file") {
      if (!file) return;
      body.file_name = file.name;
      body.file_size = file.size;
      body.duration_seconds = file.duration;
    }
    try {
      const saved = mode === "edit" && item ? await update({ id: item.id, ...body }).unwrap() : await add(body).unwrap();
      onChange(from === "list" ? { kind: "list", highlight: mode === "add" ? saved.id : null } : null);
    } catch (e) {
      const type = ourSpaceErrorType(e);
      setError(
        type === "LIST_FULL"
          ? t("listFull")
          : type === "ALREADY_ON_LIST"
            ? t("alreadyOnList")
            : type === "ALREADY_WATCHED"
              ? t("alreadyWatched")
              : type === "HTTP_422" && source === "url"
                ? t("badLink")
                : tErr("generic"),
      );
    }
  };

  const size = (bytes: number | null) =>
    bytes === null
      ? ""
      : bytes >= 1e9
        ? new Intl.NumberFormat(locale, { style: "unit", unit: "gigabyte", maximumFractionDigits: 1 }).format(bytes / 1e9)
        : bytes >= 1e6
          ? new Intl.NumberFormat(locale, { style: "unit", unit: "megabyte", maximumFractionDigits: 0 }).format(bytes / 1e6)
          : new Intl.NumberFormat(locale, { style: "unit", unit: "kilobyte", maximumFractionDigits: 0 }).format(
              Math.max(1, bytes / 1e3),
            );

  const head = (label: string) => (
    <div className="flex items-center">
      <div className={`${s.wlStep} min-w-0 flex-1 truncate`}>{label}</div>
      {!phone ? (
        <button type="button" className={s.wlX} aria-label={t("close")} onClick={back}>
          <Ic>{CLOSE}</Ic>
        </button>
      ) : null}
    </div>
  );

  if (step === 1) {
    return (
      <form
        className={`${s.wlWin} ${sheet(phone)} gap-3.5 p-6 max-sm:!px-4 max-sm:!pb-6 max-sm:!pt-2.5`}
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        {phone ? <div className={`${s.wlGrab} mb-1`} /> : null}
        {head(mode === "edit" && item ? t("editStep", { title: item.title }) : t("step1"))}
        <div className={`${s.wlH1} -mt-1 text-2xl`}>{t("step1Title")}</div>
        <label className={s.wlIn}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            dir="auto"
            autoFocus
            aria-label={t("step1Title")}
            disabled={busy}
          />
        </label>
        <div className={`${s.wlSm2} leading-[1.45]`}>{t("step1Hint")}</div>
        <button type="submit" className={`${s.wlBtn} ${s.wlSolid} h-[46px] justify-center max-sm:!h-[50px]`} disabled={!title.trim() || busy}>
          {looking ? <span className={s.spinner} /> : null}
          {t("nextBtn")}
        </button>
      </form>
    );
  }

  const options: { id: WatchlistSource; icon: ReactNode; name: string; sub: string; off?: boolean }[] = [
    { id: "url", icon: LINK, name: t("optLink"), sub: t("optLinkSub") },
    { id: "file", icon: FILE, name: phone ? t("optFilePhone") : t("optFile"), sub: t("optFileSub") },
    { id: "screen", icon: SCREEN, name: t("optScreen"), sub: phone ? t("optScreenPhone") : t("optScreenSub"), off: phone },
    { id: "none", icon: LATER, name: t("optLater"), sub: t("optLaterSub") },
  ];

  return (
    <form
      className={`${s.wlWin} ${sheet(phone)} gap-4 px-7 pb-7 pt-[26px] max-sm:!gap-3.5 max-sm:!px-4 max-sm:!pb-6 max-sm:!pt-2.5`}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {phone ? <div className={`${s.wlGrab} mb-1`} /> : null}
      {head(mode === "edit" ? t("editStep", { title: title.trim() }) : t("step2", { title: title.trim() }))}
      <div className={`${s.wlH1} -mt-1.5 text-[28px] max-sm:!text-2xl`}>{t("step2Title")}</div>
      <div role="radiogroup" aria-label={t("step2Title")} className="flex flex-col gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={source === o.id}
            className={s.wlOpt}
            disabled={o.off || busy}
            onClick={() => {
              setError(null);
              if (o.id === "file") chooseFile();
              else setSource(o.id);
            }}
          >
            <span className={s.wlOi}>
              <Ic size={19}>{o.icon}</Ic>
            </span>
            <span>
              <b>{o.name}</b>
              <span className={s.wlOptSub}>{o.sub}</span>
            </span>
            <span className={s.wlRd} />
          </button>
        ))}
      </div>
      {source === "url" ? (
        <label className={`${s.wlIn} ${s.wlInOn} text-sm`}>
          <Ic>{LINK}</Ic>
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder={t("linkPlaceholder")}
            dir="ltr"
            inputMode="url"
            autoFocus={!link}
            maxLength={2048}
            disabled={busy}
            aria-label={t("optLink")}
          />
        </label>
      ) : null}
      {source === "file" && file ? (
        <>
          <button type="button" className={`${s.wlIn} ${s.wlInOn} cursor-pointer border-0 font-mono text-[13px]`} onClick={chooseFile} disabled={busy}>
            <Ic>{FILE}</Ic>
            <span className="min-w-0 truncate" dir="ltr">
              {file.name}
            </span>
            <span className="ms-auto shrink-0 font-parkinsans text-xs text-[var(--wl-dim)]">{size(file.size)}</span>
          </button>
          <div className={s.wlTip}>
            <Ic>{LOCK}</Ic>
            <span>{t("fileTip")}</span>
          </div>
        </>
      ) : null}
      {error ? (
        <div className={s.wlErr} role="alert">
          {error}
        </div>
      ) : null}
      <div className="flex gap-2.5">
        {/* The phone sheet has the one button (canvas WLM-Phone-Add); pulling it down starts over. */}
        {!phone ? (
          <button type="button" className={`${s.wlBtn} h-12`} onClick={() => onStep(1)} disabled={busy}>
            {t("back")}
          </button>
        ) : null}
        <button
          type="submit"
          className={`${s.wlBtn} ${s.wlSolid} h-12 flex-1 justify-center max-sm:!h-[50px]`}
          disabled={!source || (source === "file" && !file) || (source === "url" && !link.trim()) || busy}
        >
          {adding || saving ? <span className={s.spinner} /> : null}
          {mode === "edit" ? t("save") : t("addToList")}
        </button>
      </div>
    </form>
  );
}

// ── Pick for us ──────────────────────────────────────────────────────────────

function PickView({
  from,
  me,
  partner,
  phone,
  onChange,
}: {
  from: "list" | null;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  phone: boolean;
  onChange: (view: WatchlistView | null) => void;
}) {
  const t = useTranslations("ourSpace.watchlist");
  const locale = useLocale();
  const who = useWho(me, partner);
  const watchNow = useWatchNow();
  const [pick, { data, isLoading, error }] = usePickWatchlistItemMutation();
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    pick(null);
  }, [pick]);

  const item = data?.item;
  const source = (x: WatchlistItem) =>
    x.source_type === "youtube" ? t("srcYoutube") : x.source_type === "url" ? t("srcLink") : x.source_type === "file" ? t("srcFile") : t("srcScreenShort");
  const person = item ? who(item.added_by) : null;

  return (
    <div className={`${s.wlWin} ${sheet(phone)} items-center gap-4 p-[26px] text-center max-sm:!px-4 max-sm:!pt-2.5`}>
      {phone ? <div className={`${s.wlGrab} mb-1`} /> : null}
      {error && !item ? (
        <>
          <div className="py-6 text-sm text-[var(--wl-dim)]">
            {ourSpaceErrorType(error) === "NOT_ENOUGH_TITLES" ? t("notEnough") : t("emptyTab")}
          </div>
          <button type="button" className={`${s.wlBtn} h-[46px]`} onClick={() => onChange(from === "list" ? { kind: "list" } : null)}>
            {t("back")}
          </button>
        </>
      ) : !item ? (
        <div className="flex h-[360px] items-center justify-center">
          <span className={s.spinner} />
        </div>
      ) : (
        <>
          <div className={s.wlStep}>{t(`pickedFrom.${new Intl.PluralRules(locale).select(data!.ready_count)}`, { count: data!.ready_count })}</div>
          <div className="shadow-[0_20px_50px_rgba(0,0,0,.5)]" style={{ borderRadius: 12, opacity: isLoading ? 0.5 : 1 }}>
            <Art item={item} width={150} height={200} radius={12} />
          </div>
          <div>
            <div className={`${s.wlH1} text-[30px] leading-tight`}>
              <bdi>{item.title}</bdi>
            </div>
            <div className={`${s.wlSm2} mt-1`}>
              {source(item)} · {person!.mine ? t("youAdded") : t("partnerAdded", { name: person!.name })}
            </div>
          </div>
          <div className="flex w-full gap-2.5">
            <button
              type="button"
              className={`${s.wlBtn} h-[46px] flex-1 justify-center`}
              disabled={isLoading}
              onClick={() => pick(item.id)}
            >
              <Ic>{DICE}</Ic>
              {t("pickAgain")}
            </button>
            <button
              type="button"
              className={`${s.wlBtn} ${s.wlSolid} h-[46px] flex-[1.3] justify-center`}
              onClick={() => {
                onChange(null);
                watchNow(item);
              }}
            >
              <Ic>{PLAY}</Ic>
              {t("watchNow")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
