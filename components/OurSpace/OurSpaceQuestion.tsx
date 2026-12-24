"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDispatch } from "react-redux";
import { LuPlus } from "react-icons/lu";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { Modal } from "@/components/UI";
import {
  ourSpaceApi,
  ourSpaceErrorType,
  useAnswerQuestionMutation,
  useAskQuestionMutation,
  useGetQuestionIdeasQuery,
  useGetQuestionsQuery,
  type OurSpaceMember,
  type OurSpaceQuestion,
  type QuestionIdea,
} from "@/lib/store/api/ourSpaceApi";
import { showError, showSuccess } from "@/utils/toast";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { usePhone, useTicker } from "./OurSpaceTogether";
import { ourSpaceFontVars } from "./fonts";
import { firstName } from "./format";
import s from "./ourSpace.module.css";

/**
 * Today's question (canvas page "15 Daily question"): the card on Our space and the "Ask"
 * window. Each of them asks one question a day; both answer it, and each answer stays hidden
 * from the other until they have answered too. An answered pair goes to Memories.
 */

function Ic({ size = 16, children }: { size?: number; children: ReactNode }) {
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
      className="shrink-0"
    >
      {children}
    </svg>
  );
}
export const CHAT = <path d="M4 5h16v11H9l-5 4z" />;
const SEND = <path d="M4 12l16-8-6 16-2.5-6.5z" />;
const LOCK = (
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>
);
const CHECK = <path d="M5 12.5l4.5 4.5L19 7.5" />;
const SHUFFLE = (
  <>
    <path d="M4 12a8 8 0 0 1 14-5.3L20 9" />
    <path d="M20 4v5h-5" />
    <path d="M20 12a8 8 0 0 1-14 5.3L4 15" />
    <path d="M4 20v-5h5" />
  </>
);
const ARROW = <path d="M5 12h14M13 6l6 6-6 6" />;
const PEN = <path d="M4 20h4L19 9l-4-4L4 16z" />;
const CLOSE = <path d="M6 6l12 12M18 6L6 18" />;

/** Our ideas in the page's language (cached once per language). */
function useIdeas() {
  const locale = useLocale();
  return useGetQuestionIdeasQuery(locale);
}

/** An idea asked as it was is shown in the viewer's own language; own words stay as typed. */
export function useQuestionText() {
  const { data } = useIdeas();
  return (text: string, key: string | null | undefined) => (key && data?.find((i) => i.key === key)?.text) || text;
}

/** A question memory's "photo": a paper card with the question on it. */
export function QuestionPaper({ text, className = "", size = "sm" }: { text: string; className?: string; size?: "sm" | "lg" }) {
  return (
    <span
      className={`relative flex flex-col justify-between overflow-hidden rounded-[2px] p-3 text-[#fbeaff] sm:p-3.5 ${className}`}
      style={{ background: "radial-gradient(circle at 80% 10%, rgba(192,38,211,.35), transparent 60%), #2a1830" }}
    >
      <span className="opacity-70">
        <Ic size={size === "lg" ? 20 : 16}>{CHAT}</Ic>
      </span>
      <span
        dir="auto"
        className={`${s.serif} line-clamp-4 break-words font-semibold leading-tight ${size === "lg" ? "text-[22px]" : "text-[14px] sm:text-[17px]"}`}
      >
        {text}
      </span>
    </span>
  );
}

/** The ideas the card and the window offer: never asked by this couple first. */
const fresh = (ideas: QuestionIdea[] | undefined) => {
  const list = ideas ?? [];
  const unasked = list.filter((i) => !i.asked);
  return unasked.length >= 3 ? unasked : list;
};

const Bubble = ({ children }: { children: ReactNode }) => (
  <div dir="auto" className="whitespace-pre-wrap break-words rounded-[6px_18px_18px_18px] bg-[#221a28] px-4 py-3.5 text-[15px] leading-snug rtl:rounded-[18px_6px_18px_18px]">
    {children}
  </div>
);

function Row({ avatar, name, tag, children }: { avatar: ReactNode; name: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-3">
      {avatar}
      <div className="min-w-0">
        <div className="mb-1.5 flex items-center gap-2 text-[13px] font-bold text-[#ede7f0]">
          <span dir="auto">{name}</span>
          {tag}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Whole hours, or minutes in the last hour; never 0. */
function hoursOrMinutes(ms: number): { hours: boolean; n: string } {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  return minutes >= 60 ? { hours: true, n: String(Math.floor(minutes / 60)) } : { hours: false, n: String(minutes) };
}

/** "5h" / "12m". */
function duration(t: ReturnType<typeof useTranslations>, ms: number) {
  const { hours, n } = hoursOrMinutes(ms);
  return t(hours ? "hours" : "minutes", { n });
}

/** "5h left" / "12m left". */
function timeLeft(t: ReturnType<typeof useTranslations>, ms: number) {
  const { hours, n } = hoursOrMinutes(ms);
  return t(hours ? "hoursLeft" : "minutesLeft", { n });
}

/** How often the card checks for the partner's question or answer. */
const POLL_MS = 5_000;

/**
 * The card on Our space. Each of them asks one question a day, so it holds at most two: the
 * partner's and yours, oldest first. It checks every few seconds while the page is in front, and
 * your own question or answer lands on it the moment guardian takes it.
 */
export function QuestionCard({
  me,
  partner,
  onAsk,
}: {
  me: OurSpaceMember;
  partner: OurSpaceMember;
  /** Opens the Ask window, with an idea already in the box when one was tapped. */
  onAsk: (idea?: QuestionIdea) => void;
}) {
  const t = useTranslations("ourSpace.question");
  const tErr = useTranslations("ourSpace.errors");
  const dispatch = useDispatch();
  const now = useTicker(30_000);
  const { data, isError } = useGetQuestionsQuery(undefined, {
    pollingInterval: POLL_MS,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  });
  const { data: ideas } = useIdeas();
  const [offset, setOffset] = useState(0);

  // A page left open: questions past their 24 h leave without waiting for the next check.
  const questions = (data?.questions ?? []).filter((q) => new Date(q.expires_at).getTime() > now.getTime());
  const nextAsk = data?.next_ask_at ? new Date(data.next_ask_at) : null;
  const canAsk = Boolean(data) && (!nextAsk || nextAsk.getTime() <= now.getTime());

  // The partner's answer completed a pair: it is a memory now, so the page reloads its memories.
  const doneIds = questions
    .filter((q) => q.status === "done")
    .map((q) => q.id)
    .join(",");
  const seenDone = useRef<string | null>(null);
  useEffect(() => {
    if (!data) return;
    const before = seenDone.current;
    seenDone.current = doneIds;
    if (before !== null && doneIds.split(",").some((id) => id && !before.split(",").includes(id))) {
      dispatch(ourSpaceApi.util.invalidateTags(["OurSpace"]));
    }
  }, [data, doneIds, dispatch]);

  let right: ReactNode = null;
  if (questions.length && canAsk) {
    right = (
      // Phone: only the plus, like the other headings, so the title keeps its line.
      <button type="button" aria-label={t("askNew")} className={`${s.pill} !h-9 shrink-0 !text-[13px] max-sm:!px-2.5`} onClick={() => onAsk()}>
        <LuPlus size={15} aria-hidden="true" />
        <span className="max-sm:hidden">{t("askNew")}</span>
      </button>
    );
  } else if (nextAsk && !canAsk) {
    right = <span className="whitespace-nowrap text-[13px] text-[#a39da7]">{t("nextIn", { time: duration(t, nextAsk.getTime() - now.getTime()) })}</span>;
  }

  let body: ReactNode;
  if (!data) {
    body = isError ? (
      <div className="relative text-[14.5px] text-[#a39da7]">{tErr("generic")}</div>
    ) : (
      <div className="relative flex min-h-[160px] items-center justify-center">
        <span className={s.spinner} />
      </div>
    );
  } else if (!questions.length) {
    const list = fresh(ideas);
    const shown = list.length ? Array.from({ length: Math.min(3, list.length) }, (_, i) => list[(offset + i) % list.length]) : [];
    body = (
      <>
        <div className={`${s.serif} relative text-[22px] font-semibold leading-tight sm:text-[28px]`}>{t("empty")}</div>
        <div className="relative -mx-3 flex min-h-[150px] flex-col">
          {shown.map((idea) => (
            <button
              key={idea.key}
              type="button"
              className="flex items-center gap-3 rounded-[14px] px-3 py-3 text-start text-[15.5px] text-[#ede7f0] transition-colors hover:bg-white/[0.04]"
              onClick={() => onAsk(idea)}
            >
              <span className="min-w-0 flex-1">{idea.text}</span>
              <span className="text-[#8a8290] rtl:-scale-x-100">
                <Ic>{ARROW}</Ic>
              </span>
            </button>
          ))}
        </div>
        <div className="relative flex items-center justify-between gap-3 border-0 border-t border-solid border-white/[0.07] pt-4">
          <button
            type="button"
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#a39da7] hover:text-[#cfc8d4]"
            onClick={() => setOffset((o) => o + 3)}
            disabled={list.length <= 3}
          >
            <Ic size={15}>{SHUFFLE}</Ic>
            {t("otherIdeas")}
          </button>
          <button type="button" className={`${s.pill} !h-9 !text-[13px]`} onClick={() => onAsk()}>
            <Ic size={15}>{PEN}</Ic>
            {t("writeOwn")}
          </button>
        </div>
      </>
    );
  } else {
    body = <QuestionSlides questions={questions} me={me} partner={partner} now={now} />;
  }

  return (
    <section data-question-card aria-label={t("title")} className={`${s.card} flex scroll-mt-24 flex-col gap-5 px-5 py-5 sm:px-7 sm:py-6`}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(circle at 100% 0%, rgba(192,38,211,.18), rgba(192,38,211,0) 55%)" }}
        aria-hidden="true"
      />
      <div className="relative flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="flex items-center gap-2.5 whitespace-nowrap">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-600/20 text-fuchsia-300">
            <Ic size={18}>{CHAT}</Ic>
          </span>
          <b className="text-[15px]">{t("title")}</b>
        </span>
        {right}
      </div>
      {body}
    </section>
  );
}

const SLIDE_GAP = 24;

/**
 * The day's questions, one at a time: a swipe (or a dot) moves to the other, so two questions
 * never make the card twice as tall. It opens on the newest one still waiting for your answer.
 */
function QuestionSlides({ questions, me, partner, now }: { questions: OurSpaceQuestion[]; me: OurSpaceMember; partner: OurSpaceMember; now: Date }) {
  const textOf = useQuestionText();
  const rowRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [heights, setHeights] = useState<number[]>([]);
  // Where a dot is taking the row: until it gets there, the scroll on the way doesn't move the dots.
  const heading = useRef<number | null>(null);

  // The card is as tall as the question on screen, not the taller of the two.
  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const slides = Array.from(el.children) as HTMLElement[];
    const measure = () => setHeights(slides.map((slide) => slide.offsetHeight));
    measure();
    const observer = new ResizeObserver(measure);
    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [questions.length]);

  const go = (index: number, smooth = true) => {
    const el = rowRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    heading.current = smooth ? index : null;
    el.scrollTo({ left: (rtl ? -1 : 1) * index * (el.clientWidth + SLIDE_GAP), behavior: smooth ? "smooth" : "auto" });
    setActive(index);
  };

  // Only when a question comes or goes, not on every check: never pull the card from under a reader.
  const ids = questions.map((q) => q.id).join(",");
  useEffect(() => {
    let target = questions.length - 1;
    for (let i = questions.length - 1; i >= 0; i -= 1) {
      if (!questions[i].mine) {
        target = i;
        break;
      }
    }
    go(target, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on the set of questions, by design
  }, [ids]);

  const onScroll = () => {
    const el = rowRef.current;
    if (!el) return;
    // The row only moves sideways. A focused input in a slide that is still growing would otherwise
    // nudge it down and hide the slide's first line.
    if (el.scrollTop) el.scrollTop = 0;
    // In right-to-left pages scrollLeft runs negative; the distance from the start is what counts.
    const index = Math.round(Math.abs(el.scrollLeft) / (el.clientWidth + SLIDE_GAP));
    if (heading.current !== null) {
      if (index === heading.current) heading.current = null;
      return;
    }
    setActive(index);
  };

  return (
    <div className="relative flex flex-col gap-4">
      <div
        ref={rowRef}
        className={`${s.scrollRow} snap-x snap-mandatory items-start !overflow-y-hidden transition-[height] duration-300 ease-out`}
        style={{ gap: SLIDE_GAP, height: heights[active] || undefined }}
        onScroll={onScroll}
      >
        {questions.map((q, i) => (
          <div key={q.id} className="w-full shrink-0 snap-start" aria-hidden={i !== active} inert={i !== active}>
            <QuestionBlock question={q} me={me} partner={partner} now={now} />
          </div>
        ))}
      </div>
      {questions.length > 1 ? (
        <div className="flex justify-center gap-1.5">
          {questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              aria-label={textOf(q.text, q.suggestion_key)}
              aria-current={i === active}
              className="flex h-5 items-center border-0 bg-transparent p-0"
              onClick={() => go(i)}
            >
              <span
                className="block h-1.5 rounded-[3px] transition-all"
                style={{ width: i === active ? 22 : 6, background: i === active ? "#f472b6" : "rgba(255,255,255,.2)" }}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** One question: who asked it, the question, both answers (theirs hidden until you answer). */
function QuestionBlock({
  question: q,
  me,
  partner,
  now,
}: {
  question: OurSpaceQuestion;
  me: OurSpaceMember;
  partner: OurSpaceMember;
  now: Date;
}) {
  const t = useTranslations("ourSpace.question");
  const tErr = useTranslations("ourSpace.errors");
  const phone = usePhone();
  const textOf = useQuestionText();
  const [answer, setAnswer] = useState("");
  const [send, { isLoading: sending }] = useAnswerQuestionMutation();
  const name = firstName(partner.name);
  const done = q.status === "done";
  const iAsked = q.asked_by === me.id;

  const submit = async () => {
    const text = answer.trim();
    if (!text || sending) return;
    try {
      await send({ id: q.id, text }).unwrap();
      setAnswer("");
    } catch (e) {
      const type = ourSpaceErrorType(e);
      showError(type === "QUESTION_EXPIRED" ? t("errExpired") : type === "ALREADY_ANSWERED" ? t("errAnswered") : tErr("generic"));
    }
  };

  const answeredTag = (
    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#86efac]">
      <Ic size={14}>{CHECK}</Ic>
      {t("answered")}
    </span>
  );
  const myAvatar = <OurSpaceAvatar name={me.name} photoUrl={me.photo_thumb_url || me.photo_url} size={40} />;
  const theirAvatar = <OurSpaceAvatar name={partner.name} photoUrl={partner.photo_thumb_url || partner.photo_url} size={40} />;

  const mine = q.mine ? (
    <Row avatar={myAvatar} name={t("you")} tag={done ? null : answeredTag}>
      <Bubble>{q.mine.text}</Bubble>
    </Row>
  ) : (
    <Row
      avatar={myAvatar}
      name={t("you")}
      tag={q.theirs.answered ? <span className="text-[12px] font-semibold text-[#fbbf24]">{t("yourTurn")}</span> : null}
    >
      <form
        className="flex gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          className="h-12 min-w-0 flex-1 rounded-3xl border-0 bg-[#1a1620] px-[18px] text-[15px] text-[#f6f4f2] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)] outline-none placeholder:text-[#8a8290] focus-visible:shadow-[inset_0_0_0_1.5px_rgba(244,114,182,.55)]"
          value={answer}
          maxLength={500}
          dir="auto"
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={t("answerPlaceholder")}
          aria-label={t("answerLabel")}
          disabled={sending}
        />
        <button
          type="submit"
          aria-label={t("send")}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-0 bg-gradient-to-br from-rose-600 to-fuchsia-600 text-white disabled:opacity-50"
          disabled={sending || !answer.trim()}
        >
          {sending ? (
            <span className={`${s.spinner} !h-4 !w-4`} />
          ) : (
            <span className="rtl:-scale-x-100">
              <Ic size={18}>{SEND}</Ic>
            </span>
          )}
        </button>
      </form>
    </Row>
  );

  const theirs = (
    <Row avatar={theirAvatar} name={name} tag={q.theirs.answered && !done ? answeredTag : null}>
      {q.theirs.text ? (
        <Bubble>{q.theirs.text}</Bubble>
      ) : q.theirs.answered ? (
        <div
          className={`flex rounded-[6px_18px_18px_18px] bg-[#221a28] px-4 py-3.5 rtl:rounded-[18px_6px_18px_18px] ${phone ? "flex-col items-start gap-2" : "items-center gap-3"}`}
        >
          {/* Not their words: those arrive only after you answer. */}
          <span className="min-w-0 flex-1 select-none text-[15px] text-transparent [text-shadow:0_0_9px_rgba(255,255,255,.75)]" aria-hidden="true">
            xxxxxx xxxx xxxxxxx xx xxxxx
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-[#f0abfc]">
            <Ic size={14}>{LOCK}</Ic>
            {t("answerToSee")}
          </span>
        </div>
      ) : (
        <div className="pt-0.5 text-[14.5px] text-[#8a8290]">{t("notYet")}</div>
      )}
    </Row>
  );

  return (
    <div className="relative flex flex-col gap-4">
      <div>
        <div className="mb-1.5 text-[13px] text-[#a39da7]">
          {iAsked ? t("youAsked") : t("theyAsked", { name })}
          {done ? null : <> · {timeLeft(t, new Date(q.expires_at).getTime() - now.getTime())}</>}
        </div>
        <div dir="auto" className={`${s.serif} break-words text-[22px] font-semibold leading-tight sm:text-[30px]`}>
          {textOf(q.text, q.suggestion_key)}
        </div>
      </div>
      <div className="flex flex-col gap-3.5">
        {iAsked ? (
          <>
            {mine}
            {theirs}
          </>
        ) : (
          <>
            {theirs}
            {mine}
          </>
        )}
      </div>
      {done ? (
        <span className="inline-flex min-w-0 items-center gap-1.5 text-[14px] text-[#b7b2ba]">
          <Ic size={15}>{CHECK}</Ic>
          <span className="truncate">{phone ? t("savedShort") : t("saved")}</span>
        </span>
      ) : null}
    </div>
  );
}

/** "Ask Maya something": a box for your own words, or one of our ideas to start from. */
export function AskQuestionWindow({
  open,
  idea,
  onClose,
  partner,
}: {
  open: boolean;
  /** Tapped on the card: already in the box. */
  idea: QuestionIdea | null;
  onClose: () => void;
  partner: OurSpaceMember;
}) {
  const t = useTranslations("ourSpace.question");
  const tErr = useTranslations("ourSpace.errors");
  const phone = usePhone();
  const { data: ideas, refetch } = useIdeas();
  const [ask, { isLoading: asking }] = useAskQuestionMutation();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<QuestionIdea | null>(null);
  const [offset, setOffset] = useState(0);
  const name = firstName(partner.name);

  useEffect(() => {
    if (!open) return;
    setText(idea?.text ?? "");
    setPicked(idea);
    setOffset(0);
  }, [open, idea]);

  const list = fresh(ideas);
  const shown = list.length ? Array.from({ length: Math.min(5, list.length) }, (_, i) => list[(offset + i) % list.length]) : [];
  // The tapped idea stays in view, at the top.
  const rows = picked && !shown.some((i) => i.key === picked.key) ? [picked, ...shown.slice(0, 4)] : shown;

  const pick = (i: QuestionIdea) => {
    if (picked?.key === i.key) {
      setPicked(null);
      setText("");
      return;
    }
    setPicked(i);
    setText(i.text);
  };

  const submit = async () => {
    const value = text.trim();
    if (!value || asking) return;
    // An idea sent as it is keeps its key, so each of them reads it in their own language.
    const key = picked && value === picked.text.trim() ? picked.key : null;
    try {
      await ask({ text: value, suggestion_key: key }).unwrap();
      onClose();
      showSuccess(t("asked", { name }));
      refetch();
    } catch (e) {
      const type = ourSpaceErrorType(e);
      if (type === "ASKED_TODAY") {
        onClose();
        showError(t("errAskedToday"));
      } else showError(tErr("generic"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !asking && onClose()}
      ariaLabel={t("askTitle", { name })}
      overlayClassName="!bg-[rgba(6,5,8,.72)] !backdrop-blur-[3px] max-sm:!items-end max-sm:!p-0"
      panelClassName={`${ourSpaceFontVars} sm:max-w-[560px] max-sm:!max-w-none`}
    >
      <form
        className={`${s.dtWin} ${phone ? "!rounded-b-none !rounded-t-[28px]" : ""} max-h-[calc(100dvh-40px)] gap-5 overflow-y-auto px-7 pb-6 pt-[26px] [&>*]:shrink-0 max-sm:!px-5 max-sm:!pb-7 max-sm:!pt-2.5`}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {phone ? <span className={s.dtGrab} aria-hidden="true" /> : null}
        <div className="flex items-center justify-between gap-3">
          <h2 className={`${s.serif} m-0 text-[26px] font-bold max-sm:!text-[23px]`}>{t("askTitle", { name })}</h2>
          <button type="button" className={s.dtX} aria-label={t("close")} onClick={onClose}>
            <Ic size={18}>{CLOSE}</Ic>
          </button>
        </div>
        <textarea
          className="min-h-[112px] w-full resize-none rounded-[20px] border-0 bg-[#1a1620] px-[18px] py-4 text-[17px] leading-snug text-[#f6f4f2] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)] outline-none placeholder:text-[#8a8290] focus-visible:shadow-[inset_0_0_0_1.5px_rgba(244,114,182,.55)] max-sm:min-h-[96px] max-sm:text-[16px]"
          value={text}
          maxLength={200}
          dir="auto"
          autoFocus={!phone && !idea}
          onChange={(e) => {
            setText(e.target.value);
            if (picked && e.target.value.trim() !== picked.text.trim()) setPicked(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={t("questionPlaceholder")}
          aria-label={t("questionLabel")}
        />
        {rows.length ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className={s.dtLbl}>{t("orPick")}</span>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#a39da7] hover:text-[#cfc8d4]"
                onClick={() => setOffset((o) => o + 5)}
                disabled={list.length <= 5}
              >
                <Ic size={14}>{SHUFFLE}</Ic>
                {t("otherIdeas")}
              </button>
            </div>
            <div className="-mx-3.5 flex flex-col">
              {rows.map((i) => {
                const on = picked?.key === i.key;
                return (
                  <button
                    key={i.key}
                    type="button"
                    aria-pressed={on}
                    className={`flex items-center gap-3 rounded-[14px] px-3.5 py-3 text-start text-[15px] transition-colors ${on ? "bg-[rgba(244,114,182,.12)] text-white" : "text-[#ede7f0] hover:bg-white/[0.04]"}`}
                    onClick={() => pick(i)}
                  >
                    <span className="min-w-0 flex-1">{i.text}</span>
                    <span className={on ? "text-[#f9a8d4]" : "text-[#8a8290] rtl:-scale-x-100"}>
                      <Ic>{on ? CHECK : ARROW}</Ic>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
        <button type="submit" className={`${s.dtCream} w-full`} disabled={asking || !text.trim()}>
          {asking ? (
            <span className={s.spinner} />
          ) : (
            <span className="rtl:-scale-x-100">
              <Ic size={17}>{SEND}</Ic>
            </span>
          )}
          {t("askButton")}
        </button>
      </form>
    </Modal>
  );
}
