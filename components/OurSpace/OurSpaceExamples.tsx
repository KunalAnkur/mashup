"use client";

import type { ReactNode } from "react";
import { LuPlus } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { ourSpaceArt } from "@/constants/assets";
import OurSpaceAvatar from "./OurSpaceAvatar";
import type { InviteContext } from "./InviteDialog";
import { addDays, shortDay } from "./format";
import s from "./ourSpace.module.css";

const FLAME = "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.6-5.6.2 2.2 1.2 3.4 2.4 3.6C10.6 8.4 10 5.2 12 2z";

function fmt(locale: string, options: Intl.DateTimeFormatOptions, date: Date) {
  return new Intl.DateTimeFormat(locale, options).format(date);
}

function ExampleChip({ corner = false }: { corner?: boolean }) {
  const t = useTranslations("ourSpace");
  return <span className={`${s.exampleChip} ${corner ? s.cornerChip : ""}`}>{t("example")}</span>;
}

/** On phones only the plus shows, so the heading keeps its room; the row below has the same add tile. */
function Pill({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={children}
      className={`${s.pill} shrink-0 max-sm:!px-2.5`}
      onClick={(e) => {
        // The card around it opens the same window; once is enough.
        e.stopPropagation();
        onClick();
      }}
    >
      <LuPlus size={15} aria-hidden="true" />
      <span className="max-sm:hidden">{children}</span>
    </button>
  );
}

/** A card that opens the invite window wherever it is clicked. Its own button is the keyboard way in. */
function Tap({ ctx, onTap, className = "", children, label }: {
  ctx: InviteContext;
  onTap: (ctx: InviteContext) => void;
  className?: string;
  children: ReactNode;
  label: string;
}) {
  return (
    <section aria-label={label} className={`${s.card} ${className} cursor-pointer`} onClick={() => onTap(ctx)}>
      {children}
    </section>
  );
}

function SectionHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2.5">
        <h2 className={`${s.h2} m-0 min-w-0 leading-tight max-sm:!text-[20px] sm:truncate`}>{title}</h2>
        <ExampleChip />
      </span>
      {action}
    </div>
  );
}

/**
 * Everything Our space holds, as faded "Example" cards so people see what they get. Before
 * linking every card opens the invite window, with a line about what was tapped. Once linked,
 * a section stays an example until it has something real, and a tap starts that feature.
 */
export default function OurSpaceExamples({
  onTap,
  myName,
  myPhoto,
  playTogether,
  streak,
  memories,
  upNext,
  dates,
  visit,
}: {
  onTap: (ctx: InviteContext) => void;
  myName: string;
  myPhoto: string | null;
  /** Play together is real (games open as usual), so it is passed in. */
  playTogether: ReactNode;
  /** Linked: the real streak card, in place of the example one. */
  streak?: ReactNode;
  /** Linked with memories: the real row, in place of the example one. */
  memories?: ReactNode;
  /** Linked with titles on the list: the real "Up next for us", in place of the example one. */
  upNext?: ReactNode;
  /** Linked: the real "Coming up for us" calendar pages. */
  dates?: ReactNode;
  /** Linked with a visit set: the real countdown. */
  visit?: ReactNode;
}) {
  const t = useTranslations("ourSpace.examples");
  const tOs = useTranslations("ourSpace");
  const locale = useLocale();
  const today = new Date();
  const upper = (text: string) => text.toLocaleUpperCase(locale);

  // Monday first, in the page's language: M T W T F S S.
  const monday = new Date(2024, 0, 1);
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt(locale, { weekday: "narrow" }, addDays(monday, i)));
  const timeOf = (hour: number) => fmt(locale, { hour: "numeric", minute: "2-digit" }, new Date(2024, 0, 1, hour, 0));
  const movieDay = addDays(today, 7);

  const calendar = (emoji: string, what: string, band: string, inDays: number) => {
    const date = addDays(today, inDays);
    return (
      <div className={`${s.cal} ${s.faded}`} aria-hidden="true">
        <span className={s.calRing} style={{ insetInlineStart: "28%" }} />
        <span className={s.calRing} style={{ insetInlineStart: "68%" }} />
        <div className={s.calPage}>
          <div className={s.calBand} style={{ background: band }}>
            {upper(fmt(locale, { month: "long" }, date))}
          </div>
          <div className={s.calDay}>{fmt(locale, { day: "numeric" }, date)}</div>
          <div className={s.calWeekday}>{upper(fmt(locale, { weekday: "long" }, date))}</div>
          <div className={s.calWhat}>
            <b className="text-[14px] leading-tight">
              {emoji} {what}
            </b>
            <span className={s.calLeft} style={{ background: `${band}1f`, color: band }}>
              {t("inDays", { count: inDays })}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const tiles: { title: string; sub: string; bg: string; tag?: boolean }[] = [
    { title: t("ticketFilm"), sub: t("filmNight", { day: fmt(locale, { weekday: "short" }, movieDay) }), bg: "linear-gradient(165deg,#38bdf8,#1e3a8a 55%,#0b1020)", tag: true },
    { title: t("tileTrains"), sub: t("addedByThem"), bg: "linear-gradient(165deg,#a3e635,#15803d 50%,#052e16)" },
    { title: t("tileRain"), sub: t("youtubeLink"), bg: "linear-gradient(165deg,#fda4af,#9d174d 55%,#1f0a14)" },
    { title: t("tileSeason"), sub: t("addedByYou"), bg: "linear-gradient(165deg,#c4b5fd,#5b21b6 55%,#120a24)" },
    { title: t("tileClocks"), sub: t("addedByThem"), bg: "linear-gradient(165deg,#fdba74,#c2410c 55%,#2a0f05)" },
  ];

  return (
    <div className="flex flex-col gap-9 pb-12 pt-1.5 sm:px-2">
      {/* Streak and next visit */}
      <div className="grid gap-[22px] xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {streak ?? (
          <section
            aria-label={`${t("streakDays")} · ${tOs("example")}`}
            className={`${s.card} cursor-pointer sm:flex sm:min-h-[200px]`}
            style={{ background: "radial-gradient(circle at 10% 30%, rgba(249,115,22,.18), rgba(249,115,22,0) 50%), #120f16" }}
            onClick={() => onTap("streak")}
          >
            <ExampleChip corner />
            <button
              type="button"
              className="flex w-full flex-col gap-4 px-5 pb-5 pt-6 text-start sm:flex-row sm:items-center sm:gap-0 sm:px-[26px] sm:py-6"
              aria-label={t("streakLine")}
            >
              <div className={`flex w-full items-center gap-3 sm:gap-6 ${s.faded}`}>
                <div
                  className="flex h-[84px] w-[84px] shrink-0 flex-col items-center justify-center rounded-full sm:h-[112px] sm:w-[112px]"
                  style={{ background: "radial-gradient(circle, rgba(251,191,36,.28), rgba(251,191,36,0) 70%)" }}
                >
                  <svg width="40" height="40" className="h-9 w-9 sm:h-10 sm:w-10" viewBox="0 0 24 24" aria-hidden="true">
                    <defs>
                      <linearGradient id="os-flame" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#fde047" />
                        <stop offset="1" stopColor="#f97316" />
                      </linearGradient>
                    </defs>
                    <path fill="url(#os-flame)" d={FLAME} />
                  </svg>
                  <span className={`${s.serif} text-[32px] font-bold leading-[.95] sm:text-[40px]`}>12</span>
                  <span className="whitespace-nowrap text-[11px] text-[#d6cfda] sm:text-[12px]">{t("streakDays")}</span>
                </div>
                <div className="relative flex min-w-0 flex-1 justify-between">
                  <span className="absolute inset-x-[13px] top-[12px] h-[3px] rounded-sm bg-white/[0.08] sm:inset-x-[22px] sm:top-[21px]" aria-hidden="true" />
                  <span
                    className="absolute start-[13px] top-[12px] h-[3px] w-1/2 rounded-sm bg-gradient-to-r sm:start-[22px] sm:top-[21px] from-amber-400 to-orange-500 rtl:bg-gradient-to-l"
                    aria-hidden="true"
                  />
                  {weekdays.map((d, i) => (
                    <span key={i} className="relative z-[1] flex flex-col items-center gap-1.5">
                      {i < 4 ? (
                        <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-500 sm:h-11 sm:w-11">
                          <svg width="22" height="22" className="h-3.5 w-3.5 sm:h-[22px] sm:w-[22px]" viewBox="0 0 24 24" aria-hidden="true">
                            <path fill="#fff7ed" d={FLAME} />
                          </svg>
                        </span>
                      ) : (
                        <span className="h-[26px] w-[26px] rounded-full bg-[#1d1922] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.1)] sm:h-11 sm:w-11" />
                      )}
                      <span className="text-[11.5px] text-[#a39da7] sm:text-[12px]">{d}</span>
                    </span>
                  ))}
                </div>
              </div>
              <span className="text-[14.5px] font-semibold text-[#f1ebf3] sm:absolute sm:bottom-[22px] sm:start-[164px] sm:end-[26px] sm:text-[15px]">
                {t("streakLine")}
              </span>
            </button>
          </section>
        )}

        {visit ?? (
        <Tap ctx="visit" onTap={onTap} label={`${t("visitUntil")} · ${tOs("example")}`} className="min-h-[200px]">
          <div
            className={`absolute inset-0 bg-[#2a2033] bg-cover bg-center ${s.faded}`}
            style={{ backgroundImage: `url(${ourSpaceArt.visit})` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[rgba(9,9,12,.85)] via-[rgba(9,9,12,.4)] via-[62%] to-[rgba(9,9,12,.15)] rtl:bg-gradient-to-l"
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-start gap-1.5 px-6 py-6 sm:px-7 sm:py-[26px]">
            <div className={`flex flex-col gap-1.5 ${s.faded}`}>
              <div className="flex items-baseline gap-2.5">
                <span className={`${s.serif} text-[64px] font-bold leading-none sm:text-[68px]`}>23</span>
                <span className="text-lg font-semibold">{t("visitDays")}</span>
              </div>
              <span className="text-[15px] font-semibold">{t("visitUntil")}</span>
            </div>
            <div className="mt-3">
              <Pill onClick={() => onTap("visit")}>{t("addVisit")}</Pill>
            </div>
          </div>
        </Tap>
        )}
      </div>

      {/* Movie-night ticket */}
      <section
        aria-label={`${t("ticketPlan")} · ${tOs("example")}`}
        className={`${s.ticket} cursor-pointer`}
        onClick={() => onTap("movieNight")}
      >
        <div className={s.ticketMain}>
          <div
            className={`absolute inset-0 bg-[#2a1424] bg-cover ${s.faded}`}
            style={{ backgroundImage: `url(${ourSpaceArt.ticket})`, backgroundPosition: "center 60%" }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[rgba(30,12,30,.92)] via-[rgba(30,12,30,.66)] to-[rgba(30,12,30,.2)] rtl:bg-gradient-to-l"
            aria-hidden="true"
          />
          <div className="relative flex flex-1 flex-col justify-between gap-5 px-4 py-6 sm:px-8">
            <span className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold tracking-[.14em] text-pink-200 sm:text-xs sm:tracking-[.32em]">{t("ticketAdmit")}</span>
              <ExampleChip />
            </span>
            <div className={`flex flex-col gap-4 ${s.faded}`}>
              <span className={`${s.serif} text-[30px] font-bold leading-tight sm:text-[40px]`}>{t("ticketFilm")}</span>
              <div className="flex text-[11px] sm:text-sm">
                {[
                  [t("ticketDate"), shortDay(movieDay, locale)],
                  [t("ticketYou"), timeOf(21)],
                  [t("ticketThem"), timeOf(13)],
                ].map(([label, value], i) => (
                  <div key={label} className={`min-w-0 ${i ? "ps-2 sm:ps-[22px]" : ""} ${i < 2 ? "border-e border-white/30 pe-2 sm:pe-[22px]" : ""}`}>
                    <div className="text-[10.5px] tracking-[.08em] text-[#e7dcec] sm:tracking-[.2em]">{label}</div>
                    <b className="whitespace-nowrap">{value}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="my-4 w-0 border-s-2 border-dashed border-[rgba(42,20,36,.35)]" aria-hidden="true" />
        <div className={`${s.ticketStub} max-lg:!w-[156px] max-lg:!px-4 max-sm:!w-[120px] max-sm:!px-3`}>
          <div className="flex flex-1 flex-col gap-2.5">
            <span className="text-[11px] font-bold tracking-[.25em] text-[#7a4a3a] max-lg:hidden">{t("ticketPick")}</span>
            <span className="text-[14px] leading-snug text-[#5b3a40] max-lg:hidden">{t("ticketBothTimes")}</span>
            <button
              type="button"
              className={`${s.stubButton} cursor-pointer max-lg:!h-auto max-lg:py-2.5 max-lg:leading-tight`}
              onClick={(e) => {
                e.stopPropagation();
                onTap("movieNight");
              }}
            >
              {t("ticketPlan")}
            </button>
          </div>
          <div className={`${s.barcode} max-lg:hidden`} aria-hidden="true" />
        </div>
      </section>

      {/* Today's question and the dates */}
      <div className="grid items-stretch gap-[22px] xl:grid-cols-[minmax(0,540px)_minmax(0,1fr)]">
        <Tap
          ctx="question"
          onTap={onTap}
          label={`${t("questionTitle")} · ${tOs("example")}`}
          className="flex flex-col gap-5 px-6 py-6 sm:px-7"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(circle at 100% 0%, rgba(192,38,211,.18), rgba(192,38,211,0) 55%)" }}
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-600/20 text-fuchsia-300" aria-hidden="true">
                💬
              </span>
              <b className="text-[15px]">{t("questionTitle")}</b>
            </span>
            <ExampleChip />
          </div>
          <div className={`relative flex flex-col gap-5 ${s.faded}`}>
            <div className={`${s.serif} text-[26px] font-semibold leading-tight sm:text-[32px]`}>{t("questionText")}</div>
            <div className="flex flex-col gap-3.5">
              <div className="grid grid-cols-[40px_1fr] items-start gap-3">
                <OurSpaceAvatar name={myName} photoUrl={myPhoto} size={40} />
                <div>
                  <div className="mb-1.5 text-[13px] font-bold text-[#ede7f0]">{t("you")}</div>
                  <div className="rounded-[6px_18px_18px_18px] bg-[#221a28] px-4 py-3.5 text-[15px] rtl:rounded-[18px_6px_18px_18px]">{t("answerMine")}</div>
                </div>
              </div>
              <div className="grid grid-cols-[40px_1fr] items-start gap-3">
                <span className="h-10 w-10 rounded-full border-2 border-dashed border-white/30" />
                <div>
                  <div className="mb-1.5 text-[13px] font-bold text-[#ede7f0]">{tOs("yourPerson")}</div>
                  <div className="rounded-[6px_18px_18px_18px] bg-[#221a28] px-4 py-3.5 text-[15px] rtl:rounded-[18px_6px_18px_18px]">{t("answerTheirs")}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            <span className="text-sm text-[#b7b2ba]">{t("questionNote")}</span>
            <Pill onClick={() => onTap("question")}>{t("askOwn")}</Pill>
          </div>
        </Tap>

        {dates ?? (
        <Tap ctx="dates" onTap={onTap} label={`${t("datesTitle")} · ${tOs("example")}`} className="flex flex-col gap-3 py-6 ps-6">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "radial-gradient(circle at 100% 0%, rgba(253,230,138,.12), rgba(253,230,138,0) 50%)" }}
            aria-hidden="true"
          />
          <div className="relative pe-6">
            <SectionHead title={t("datesTitle")} action={<Pill onClick={() => onTap("dates")}>{t("addDate")}</Pill>} />
          </div>
          <div className={`${s.scrollRow} relative py-1.5 pe-6 ps-0.5`}>
            <button
              type="button"
              className={`${s.cal} ${s.calGhost} cursor-pointer text-inherit`}
              onClick={(e) => {
                e.stopPropagation();
                onTap("dates");
              }}
            >
              <span className={s.calRing} style={{ insetInlineStart: "28%" }} aria-hidden="true" />
              <span className={s.calRing} style={{ insetInlineStart: "68%" }} aria-hidden="true" />
              <span className={s.calPage}>
                <span className={s.plusCircle}>
                  <LuPlus size={22} />
                </span>
                <b className="text-[14px]">{t("addDate")}</b>
                <span className="px-4 text-center text-xs text-[#8f8994]">{t("addDateHint")}</span>
              </span>
            </button>
            {calendar("🎂", t("birthday"), "#e11d48", 7)}
            {calendar("✈️", t("togetherAgain"), "#0284c7", 20)}
            {calendar("💞", t("anniversary"), "#db2777", 37)}
          </div>
          <span className="relative pe-6 text-[13px] text-[#a39da7]">{t("datesNote")}</span>
        </Tap>
        )}
      </div>

      {/* Up next */}
      {upNext ?? (
        <section className="flex flex-col gap-3.5" aria-label={`${t("upNextTitle")} · ${tOs("example")}`}>
          <SectionHead title={t("upNextTitle")} action={<Pill onClick={() => onTap("upNext")}>{t("addTitle")}</Pill>} />
          <div className={`${s.scrollRow} pb-2.5 pt-1`}>
            <button type="button" className={`${s.addTile} cursor-pointer`} onClick={() => onTap("upNext")}>
              <span className={s.plusCircle}>
                <LuPlus size={24} />
              </span>
              {t("addTitle")}
              <span className="px-3.5 text-xs font-normal text-[#8f8994]">{t("addTitleHint")}</span>
            </button>
            <div className={`flex gap-4 ${s.faded} cursor-pointer`} onClick={() => onTap("upNext")} aria-hidden="true">
              {tiles.map((tile) => (
                <div key={tile.title} className={s.tile} style={{ background: tile.bg }}>
                  {tile.tag ? (
                    <span className="absolute start-2.5 top-2.5 inline-flex h-6 items-center rounded-xl bg-black/45 px-2.5 text-[11px] font-semibold text-amber-200">
                      ★ {t("movieNightTag")}
                    </span>
                  ) : null}
                  <div className={s.tileText}>
                    <b className={`${s.serif} text-[19px] leading-tight`}>{tile.title}</b>
                    <span className="text-xs text-white/80">{tile.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {playTogether}

      {/* Memories */}
      {memories ?? (
        <section className="flex flex-col gap-3.5" aria-label={`${t("memoriesTitle")} · ${tOs("example")}`}>
          <SectionHead title={t("memoriesTitle")} action={<Pill onClick={() => onTap("memories")}>{t("add")}</Pill>} />
          <div className={`${s.scrollRow} items-start gap-7 px-2 py-2.5`}>
            <button
              type="button"
              className={`${s.polaroid} ${s.polaroidGhost} -rotate-2 cursor-pointer`}
              onClick={() => onTap("memories")}
            >
              <span className="flex h-[150px] flex-col items-center justify-center gap-2.5 rounded-sm bg-pink-400/[0.06]">
                <span className={s.plusCircle}>
                  <LuPlus size={22} />
                </span>
                <b className="text-[14px]">{t("addMemory")}</b>
              </span>
              <span className="h-[46px]" />
            </button>
            <div className={`flex items-start gap-7 ${s.faded} cursor-pointer`} onClick={() => onTap("memories")} aria-hidden="true">
              <div className={`${s.polaroid} -rotate-3`}>
                <div className="h-[150px] bg-cover bg-center" style={{ backgroundImage: `url(${ourSpaceArt.memory})` }} />
                <div className="px-1 pb-3 pt-2">
                  <div className={`${s.hand} text-2xl leading-none`}>{t("memFilm")}</div>
                  <div className="text-[11px] text-[#7a6f80]">
                    {shortDay(addDays(today, -9), locale)} · {t("memFileShare")}
                  </div>
                </div>
              </div>
              <div className={`${s.polaroid} rotate-2`}>
                <div className="flex h-[150px] flex-col items-center justify-center gap-1 bg-[#1a1424]">
                  <span className="text-2xl text-amber-400">★</span>
                  <span className={`${s.serif} text-[30px] font-bold text-white`} dir="ltr">
                    1:42:10
                  </span>
                </div>
                <div className="px-1 pb-3 pt-2">
                  <div className={`${s.hand} text-2xl leading-none`}>{t("memOurMoment")}</div>
                  <div className="text-[11px] text-[#7a6f80]">{t("memSavedByYou", { film: t("memFilm") })}</div>
                </div>
              </div>
              <div className={`${s.polaroid} -rotate-[1.5deg]`}>
                <div className="flex h-[150px]">
                  <div className="flex flex-1 items-end bg-blue-500 p-2.5 font-bold text-white">{t("memBlue")}</div>
                  <div className="flex flex-1 items-end justify-end bg-pink-500 p-2.5 font-bold text-white">{t("memPink")}</div>
                </div>
                <div className="px-1 pb-3 pt-2">
                  <div className={`${s.hand} text-2xl leading-none`}>{t("memColours")}</div>
                  <div className="text-[11px] text-[#7a6f80]">{shortDay(addDays(today, -10), locale)}</div>
                </div>
              </div>
              <div className={`${s.polaroid} rotate-3`}>
                <div className="relative h-[150px] bg-cover bg-center" style={{ backgroundImage: `url(${ourSpaceArt.ticket})` }}>
                  <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-sm font-bold text-white">
                    {t("memAddName")}
                  </span>
                </div>
                <div className="px-1 pb-3 pt-2">
                  <div className={`${s.hand} text-2xl leading-none`}>{t("memScreenShare")}</div>
                  <div className="text-[11px] text-[#7a6f80]">{shortDay(addDays(today, -12), locale)}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
