"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import {
  useGetMemoriesInfiniteQuery,
  type MemoryFilter,
  type OurSpaceMemory,
} from "@/lib/store/api/ourSpaceApi";
import MemoryView from "./OurSpaceMemoryView";
import { MemoryPolaroid, usePhone, type MemoryFocus } from "./OurSpaceTogether";
import { CLOSE, Ic, PLUS, sheet } from "./OurSpaceWatchlist";
import { ourSpaceFontVars } from "./fonts";
import s from "./ourSpace.module.css";

/** Small tilts: in a grid, the row's bigger ones look messy (canvas page 17, MS-1). */
const TILTS = [-1.5, 1.2, -1, 1.5, -1.2, 1, -1.4, 1.3];

const FILTERS: MemoryFilter[] = ["all", "nights", "questions", "added"];

/** Which filters a memory shows under (as guardian sorts them). */
function inFilter(m: OurSpaceMemory, filter: MemoryFilter): boolean {
  if (filter === "nights") return !m.created_by && m.kind !== "question";
  if (filter === "questions") return m.kind === "question";
  if (filter === "added") return Boolean(m.created_by);
  return true;
}

/**
 * Memories · See all: every memory, a month at a time, in the same window as Up next's list
 * (canvas page "NEW · 17 Memories · See all"). A tap opens the memory on top of it.
 */
export default function MemoriesWindow({
  open,
  onClose,
  onAdd,
  meId,
  partnerName,
  photos,
  fresh,
  focus,
}: {
  open: boolean;
  onClose: () => void;
  /** "+ Add a memory": the add window opens over this one, which stays open. */
  onAdd: () => void;
  meId: string;
  partnerName: string;
  photos?: { me: string | null; partner: string | null; myName: string };
  /** The memory just added: it glows and is brought into view. */
  fresh: OurSpaceMemory | null;
  /** From the bell, a memory that isn't on the row: found (older pages load), shown and lit. */
  focus?: MemoryFocus | null;
}) {
  const t = useTranslations("ourSpace.examples");
  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel={t("memoriesTitle")}
      overlayClassName="!items-start !bg-[rgba(6,5,8,.72)] !backdrop-blur-[3px] sm:!pt-[70px] max-sm:!items-end max-sm:!p-0"
      panelClassName={`${ourSpaceFontVars} ${s.w2} sm:max-w-[1040px] max-sm:!max-w-none`}
    >
      {open ? (
        <MemoriesList
          onClose={onClose}
          onAdd={onAdd}
          meId={meId}
          partnerName={partnerName}
          photos={photos}
          fresh={fresh}
          focus={focus ?? null}
        />
      ) : null}
    </Modal>
  );
}

function MemoriesList({
  onClose,
  onAdd,
  meId,
  partnerName,
  photos,
  fresh,
  focus,
}: {
  onClose: () => void;
  onAdd: () => void;
  meId: string;
  partnerName: string;
  photos?: { me: string | null; partner: string | null; myName: string };
  fresh: OurSpaceMemory | null;
  focus: MemoryFocus | null;
}) {
  const t = useTranslations("ourSpace.memories");
  const tEx = useTranslations("ourSpace.examples");
  const tErr = useTranslations("ourSpace.errors");
  const tSpace = useTranslations("ourSpace");
  const locale = useLocale();
  const phone = usePhone();
  const [filter, setFilter] = useState<MemoryFilter>("all");
  const [opened, setOpened] = useState<OurSpaceMemory | null>(null);
  // Deleted here and gone at once, before the pages reload; focus then falls back to this window.
  const [deleted, setDeleted] = useState<string[]>([]);
  const [atEnd, setAtEnd] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const {
    data,
    currentData,
    isFetching,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useGetMemoriesInfiniteQuery(filter, { refetchOnMountOrArgChange: true });
  // An older page that failed: it waits for Try again, so the list can't keep asking.
  const [pageFailed, setPageFailed] = useState(false);
  const loadMore = async () => {
    setPageFailed(false);
    const result = await fetchNextPage();
    setPageFailed(result.isError);
  };

  // The counts stay on the chips while another filter loads.
  const counts = data?.pages[0]?.counts ?? null;
  const loaded = currentData?.pages.flatMap((p) => p.items).filter((m) => !deleted.includes(m.id)) ?? null;

  // A memory just added shows at once, in its place by date, before the list has reloaded.
  const items = useMemo(() => {
    if (!loaded) return null;
    if (!fresh || !inFilter(fresh, filter) || loaded.some((m) => m.id === fresh.id)) return loaded;
    const at = loaded.findIndex((m) => m.happened_on <= fresh.happened_on);
    return at < 0 ? [...loaded, fresh] : [...loaded.slice(0, at), fresh, ...loaded.slice(at)];
  }, [loaded, fresh, filter]);

  // A month at a time, newest first. A past year says its year.
  const months = useMemo(() => {
    if (!items) return [];
    const thisYear = new Date().getFullYear();
    const groups: { key: string; label: string; items: { memory: OurSpaceMemory; index: number }[] }[] = [];
    items.forEach((memory, index) => {
      const key = memory.happened_on.slice(0, 7);
      let group = groups[groups.length - 1];
      if (!group || group.key !== key) {
        const year = Number(key.slice(0, 4));
        const label = new Intl.DateTimeFormat(locale, {
          month: "long",
          ...(year === thisYear ? {} : { year: "numeric" }),
          timeZone: "UTC",
        }).format(new Date(`${key}-15T12:00:00Z`));
        group = { key, label: label.charAt(0).toLocaleUpperCase(locale) + label.slice(1), items: [] };
        groups.push(group);
      }
      group.items.push({ memory, index });
    });
    return groups;
  }, [items, locale]);

  // Adding from a filter it doesn't belong to: back to All, where it shows.
  useEffect(() => {
    if (fresh && !inFilter(fresh, filter)) setFilter("all");
    // Only when a new memory arrives, not when the filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh?.id]);

  // From the bell: look for it in All, page by page.
  const [seek, setSeek] = useState<string | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  useEffect(() => {
    if (!focus) return;
    setFilter("all");
    setSeek(focus.id);
    // Each tap on the bell is a new look, even for the same memory.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.n]);
  useEffect(() => {
    if (!lit) return;
    const timer = window.setTimeout(() => setLit(null), 4000);
    return () => window.clearTimeout(timer);
  }, [lit]);

  // Bring the new or sought memory into view, once: not again each time an older page loads.
  const shownRef = useRef<string | null>(null);
  useEffect(() => {
    const id = seek ?? fresh?.id ?? null;
    if (!id || !items || shownRef.current === id) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-memory="${id}"]`);
    if (el) {
      shownRef.current = id;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (seek === id) {
        setSeek(null);
        setLit(id);
      }
      return;
    }
    if (seek !== id || isFetching) return;
    if (hasNextPage && !pageFailed) void loadMore();
    else if (!hasNextPage) setSeek(null);
    // loadMore is a fresh function each render; the state it reads is listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seek, fresh, items, hasNextPage, isFetching, pageFailed]);

  const choose = (next: MemoryFilter) => {
    setFilter(next);
    setSeek(null);
    setPageFailed(false);
    listRef.current?.scrollTo({ top: 0 });
  };

  // Older pages load as the end comes near. A failed page waits for Try again, so it can't loop.
  const pages = currentData?.pages.length ?? 0;
  useEffect(() => {
    const node = sentinelRef.current;
    const root = listRef.current;
    if (!node || !root || !hasNextPage || isFetchingNextPage || pageFailed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { root, rootMargin: "0px 0px 400px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
    // loadMore is a new function each render; the observer is rebuilt on the state it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNextPage, isFetchingNextPage, pageFailed, pages]);

  const onScroll = () => {
    const el = listRef.current;
    if (el) setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 8);
  };
  useEffect(onScroll, [items]);

  const labels: Record<MemoryFilter, string> = {
    all: t("filterAll"),
    nights: t("filterNights"),
    questions: t("filterQuestions"),
    added: t("filterAdded"),
  };
  const skeletons = (count: number) =>
    Array.from({ length: count }, (_, i) => (
      <div key={i} className={s.msSkel} aria-hidden="true">
        <i className="h-[112px] sm:h-[128px]" />
        <i style={{ height: 16, width: "70%", marginTop: 10 }} />
        <i style={{ height: 9, width: "50%", margin: "6px 0 14px" }} />
      </div>
    ));

  return (
    <div className={`${s.wlWin} ${s.shWin} ${sheet(phone, true)} sm:max-h-[min(860px,calc(100dvh-100px))]`}>
      {phone ? <div className={`${s.wlGrab} mb-1.5 mt-2.5`} /> : null}
      <div className="flex items-start justify-between gap-5 px-10 pb-[26px] pt-9 max-sm:!gap-3 max-sm:!px-4 max-sm:!pb-4 max-sm:!pt-2">
        <h2 className={`${s.wlH1} m-0 min-w-0 self-center text-[36px] leading-[1.1] max-sm:!text-[26px]`}>{tEx("memoriesTitle")}</h2>
        <button type="button" className={`${s.shX} max-sm:!h-10 max-sm:!w-10`} aria-label={t("close")} onClick={onClose}>
          <Ic size={20}>{CLOSE}</Ic>
        </button>
      </div>

      <div className="flex items-center justify-between gap-4 px-10 pb-[26px] max-sm:!px-4 max-sm:!pb-3.5">
        <div role="tablist" aria-label={tEx("memoriesTitle")} className={`${s.shChips} max-sm:!rounded-[21px]`}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`${s.shChip} max-sm:!h-[34px] max-sm:!px-[13px] max-sm:!text-[13px]`}
              onClick={() => choose(f)}
            >
              {labels[f]} {counts ? <b>{counts[f]}</b> : null}
            </button>
          ))}
        </div>
        {!phone ? (
          <button type="button" className={s.shCream} onClick={onAdd}>
            <Ic size={18}>{PLUS}</Ic>
            {t("addMemory")}
          </button>
        ) : null}
      </div>

      <div ref={listRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-y-auto px-10 pb-10 pt-1 max-sm:!px-4 max-sm:!pb-4">
        {items === null && isError && !isFetching ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-[var(--wl-dim)]">
            {tErr("generic")}
            <button type="button" className={`${s.shGhost} !h-9 !text-[13px]`} onClick={() => refetch()}>
              {tSpace("tryAgain")}
            </button>
          </div>
        ) : items === null ? (
          <div className={s.msGrid}>{skeletons(phone ? 4 : 10)}</div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-sm text-[var(--wl-dim)]">{t("emptyFilter")}</div>
        ) : (
          <div className="flex flex-col gap-7 max-sm:!gap-5">
            {months.map((month) => (
              <section key={month.key} className="flex flex-col gap-[22px] max-sm:!gap-4" aria-label={month.label}>
                <div className="flex items-center gap-4">
                  <h3 className={`${s.hand} m-0 text-[34px] font-semibold leading-none text-[#fbcfe8] max-sm:!text-[28px]`}>{month.label}</h3>
                  <span className="h-px flex-1 bg-white/[.08]" aria-hidden="true" />
                </div>
                <div className={s.msGrid}>
                  {month.items.map(({ memory, index }) => (
                    <MemoryPolaroid
                      key={memory.id}
                      memory={memory}
                      meId={meId}
                      partnerName={partnerName}
                      glow={fresh?.id === memory.id || lit === memory.id}
                      look="grid"
                      style={{ transform: `rotate(${TILTS[index % TILTS.length]}deg)` }}
                      onOpen={() => setOpened(memory)}
                    />
                  ))}
                </div>
              </section>
            ))}
            {isFetchingNextPage ? <div className={s.msGrid}>{skeletons(phone ? 2 : 5)}</div> : null}
            {pageFailed ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center text-sm text-[var(--wl-dim)]">
                {tErr("generic")}
                <button type="button" className={`${s.shGhost} !h-9 !text-[13px]`} onClick={() => loadMore()}>
                  {tSpace("tryAgain")}
                </button>
              </div>
            ) : null}
            <div ref={sentinelRef} className="h-px" aria-hidden="true" />
          </div>
        )}
      </div>
      {!phone && !atEnd ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] rounded-b-[30px] bg-gradient-to-b from-[rgba(20,16,23,0)] to-[#141017]" />
      ) : null}
      {phone ? (
        <div className="shrink-0 px-4 pb-6 pt-3 shadow-[0_-1px_0_var(--wl-line)]">
          <button type="button" className={`${s.shCream} h-[50px] w-full justify-center`} onClick={onAdd}>
            <Ic size={18}>{PLUS}</Ic>
            {t("addMemory")}
          </button>
        </div>
      ) : null}
      <MemoryView
        // The newest copy, so a rename by the partner shows in the open memory too.
        memory={opened ? items?.find((m) => m.id === opened.id) ?? opened : null}
        meId={meId}
        partnerName={partnerName}
        photos={photos}
        onClose={() => setOpened(null)}
        onDeleted={(id) => setDeleted((ids) => [...ids, id])}
      />
    </div>
  );
}
