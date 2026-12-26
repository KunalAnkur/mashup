"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { LuX } from "react-icons/lu";
import { useTranslations } from "@/i18n/I18nProvider";
import type { RootState } from "@/lib/store";
import {
  ourSpaceApi,
  ourSpaceErrorType,
  useCancelInviteMutation,
  useGetLiveQuery,
  useGetOurSpaceQuery,
  useGetOurSpaceStatusQuery,
  useMarkNotificationsReadMutation,
  type OurSpaceMemory,
  type QuestionIdea,
  type WatchlistItem,
} from "@/lib/store/api/ourSpaceApi";
import { GameCard } from "@/components/Games/GameCard";
import { useGameGallery } from "@/components/Games/useGameGallery";
import GuestSignInModal from "@/components/Billing/GuestSignInModal";
import { dashGamesGridClass, dashPageContentWrapClass } from "@/components/UI/classTokens";
import { showError, showSuccess } from "@/utils/toast";
import { ourSpaceFontVars } from "./fonts";
import InviteDialog, { type InviteContext } from "./InviteDialog";
import OurSpaceExamples from "./OurSpaceExamples";
import OurSpaceBell from "./OurSpaceBell";
import { RoomRequestNotice } from "./RoomLinkCard";
import OurSpaceHero from "./OurSpaceHero";
import { LiveControl, MemoriesRow, StreakCard, useTicker, type MemoryFocus } from "./OurSpaceTogether";
import AddMemoryWindow, { AddedToast } from "./OurSpaceAddMemory";
import MemoriesWindow from "./OurSpaceMemoriesWindow";
import { UpNext, WatchlistWindow, type WatchlistView } from "./OurSpaceWatchlist";
import { DatesSection, DatesWindow, VisitCard, type DateFocus, type DatesView } from "./OurSpaceDates";
import { MovieNightTicket, MovieNightWindow, TicketPlanLine, type MovieNightView } from "./OurSpaceMovieNight";
import { useWatchNow } from "./OurSpaceWatchlist";
import { AskQuestionWindow, QuestionCard } from "./OurSpaceQuestion";
import { firstName } from "./format";
import s from "./ourSpace.module.css";
import { trackOurSpace } from "@/lib/analytics";

/** Games open exactly as on the Games page: no invite needed, before or after linking. */
function PlayTogether() {
  const t = useTranslations("ourSpace.examples");
  const router = useRouter();
  const { games, opening, play } = useGameGallery();
  if (games.length === 0) return null;
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${s.h2} m-0`}>{t("playTitle")}</h2>
        <button type="button" className={s.pill} onClick={() => router.push("/games")}>
          {t("allGames")}
        </button>
      </div>
      <div className={dashGamesGridClass}>
        {games.map((entry) => (
          <GameCard
            key={entry.gameId}
            entry={entry}
            opening={opening === entry.gameId}
            disabled={opening !== null}
            onPlay={play}
          />
        ))}
      </div>
    </section>
  );
}

/** A note on top of the page ("Maya accepted your invite"), until closed. */
function Notice({ title, body, onClose }: { title: string; body: string; onClose: () => void }) {
  const t = useTranslations("ourSpace.notices");
  return (
    <div
      role="status"
      className="relative flex items-start gap-3 rounded-[22px] bg-[#16121b] px-5 py-4 shadow-[inset_0_0_0_1px_rgba(244,114,182,.25)] sm:mx-2"
    >
      <span className="text-xl" aria-hidden="true">
        💌
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-[15px]">{title}</b>
        <span className="text-[13.5px] text-[#b7b2ba]">{body}</span>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("close")}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
      >
        <LuX size={16} />
      </button>
    </div>
  );
}

/**
 * Our space. Before linking: the whole page with faded examples, and every card opens the
 * invite window. While an invite is open: who you're waiting for. Once linked: both of you,
 * both clocks (Phase 1; the sections fill in from Phase 2 on).
 */
export default function OurSpaceHome() {
  const t = useTranslations("ourSpace");
  const tInv = useTranslations("ourSpace.invite");
  const tErr = useTranslations("ourSpace.errors");
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const isGuest = Boolean(user?.isGuestUser);
  // Signed out, AuthGuard is already on its way to the sign-in page.
  // While an invite is open, check now and then (and on coming back to the tab) whether it was accepted.
  const [waiting, setWaiting] = useState(false);
  const { data, isLoading, error, isFetching } = useGetOurSpaceQuery(undefined, {
    skip: !token,
    pollingInterval: waiting ? 15000 : 0,
    refetchOnFocus: true,
  });
  const linked = Boolean(data?.linked);
  // The bell's red dot and who is in a room: asked again now and then while the page is in view.
  const { data: status, refetch: refetchStatus } = useGetOurSpaceStatusQuery(undefined, {
    skip: !token || isGuest,
    pollingInterval: linked ? 30000 : 0,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });
  // Rooms report joins and leaves the moment they happen; this is how soon the page hears it.
  const { data: liveNow } = useGetLiveQuery(undefined, {
    skip: !token || !linked,
    pollingInterval: 10000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
  });
  const live = liveNow ?? (data?.linked ? data.live : null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const dispatch = useDispatch();
  const pageLinked = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    pageLinked.current = data?.linked;
    setWaiting(Boolean(data && !data.linked && data.invite));
    // Linked or unlinked since the sidebar last asked: let it catch up.
    if (data && status && data.linked !== status.linked) refetchStatus();
  }, [data, status, refetchStatus]);
  // The other way round: a new status says the partner unlinked (or linked) while this page was open.
  useEffect(() => {
    if (status && pageLinked.current !== undefined && status.linked !== pageLinked.current) {
      dispatch(ourSpaceApi.util.invalidateTags(["OurSpace"]));
    }
  }, [status, dispatch]);
  // Someone came or went: today's minutes, the streak and memories may have moved, and a
  // "Maya is watching" note may be waiting.
  const liveKey = live ? `${live.partner?.room_id ?? ""}|${live.me?.room_id ?? ""}|${live.together}` : "";
  const lastLiveKey = useRef(liveKey);
  useEffect(() => {
    const before = lastLiveKey.current;
    lastLiveKey.current = liveKey;
    if (before && liveKey && before !== liveKey) dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceStatus"]));
  }, [liveKey, dispatch]);
  // A new bell note (a date or a title the partner added) means the page has changed too.
  const unread = status?.unread_count ?? 0;
  const lastUnread = useRef(unread);
  useEffect(() => {
    const before = lastUnread.current;
    lastUnread.current = unread;
    if (unread > before) dispatch(ourSpaceApi.util.invalidateTags(["OurSpace"]));
  }, [unread, dispatch]);
  // A memory added, renamed or deleted by either of you (no bell note for most of these):
  // the row and the See all window reload.
  const memoriesMark = status?.memories_changed_at;
  const lastMemoriesMark = useRef(memoriesMark);
  useEffect(() => {
    const before = lastMemoriesMark.current;
    lastMemoriesMark.current = memoriesMark;
    if (before !== undefined && memoriesMark !== undefined && before !== memoriesMark) {
      dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceMemories"]));
    }
  }, [memoriesMark, dispatch]);
  // While you're together, minutes and the streak move every minute.
  useGetOurSpaceQuery(undefined, { skip: !token || !live?.together, pollingInterval: 60000, skipPollingIfUnfocused: true });

  const [markRead] = useMarkNotificationsReadMutation();
  const [cancelInvite] = useCancelInviteMutation();
  const [dialog, setDialog] = useState<{ open: boolean; ctx: InviteContext | null }>({ open: false, ctx: null });
  const [guestOpen, setGuestOpen] = useState(false);
  const [watchlist, setWatchlist] = useState<WatchlistView | null>(null);
  const [datesView, setDatesView] = useState<DatesView | null>(null);
  const [dateFocus, setDateFocus] = useState<DateFocus | null>(null);
  const [addingMemory, setAddingMemory] = useState(false);
  const [allMemories, setAllMemories] = useState(false);
  // A memory from the bell that isn't on the row (only the newest show there): See all finds it.
  const [allMemoriesFocus, setAllMemoriesFocus] = useState<MemoryFocus | null>(null);
  // The memory just added: first in the row with a sparkle, and the Undo toast.
  const [freshMemory, setFreshMemory] = useState<OurSpaceMemory | null>(null);
  const [memoryFocus, setMemoryFocus] = useState<MemoryFocus | null>(null);
  const endFresh = useCallback(() => setFreshMemory(null), []);
  const [movieView, setMovieView] = useState<MovieNightView | null>(null);
  // The Ask window; `idea` is the one tapped on the card.
  const [asking, setAsking] = useState<{ idea: QuestionIdea | null } | null>(null);
  const router = useRouter();
  const watchNow = useWatchNow();
  // A page left open: the ticket goes back to the example 3 h after the start, without a reload.
  const minute = useTicker(60_000);
  const movieNight =
    data?.linked && data.movie_night && new Date(data.movie_night.ends_at).getTime() > minute.getTime() ? data.movie_night : null;

  const myName = user?.name || user?.username || "";
  const myPhoto = user?.profile || null;

  // Linked: a tap on a section starts that feature. The streak's way in is watching together.
  const openFeature = (ctx: InviteContext) => {
    if (ctx === "streak") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (!live?.partner && !live?.me) setPickerOpen(true);
    }
    // The example list's add tile and "Add a title" start the first title.
    if (ctx === "upNext") setWatchlist({ kind: "add", from: null });
    // No visit yet: the countdown card opens Add a date for the visit only.
    if (ctx === "visit") setDatesView({ kind: "add", preset: "visit", only: true });
    if (ctx === "dates") setDatesView({ kind: "add" });
    if (ctx === "memories") setAddingMemory(true);
    if (ctx === "movieNight") setMovieView({ kind: "plan" });
    if (ctx === "question") setAsking({ idea: null });
  };

  // The ticket's "Open our room": join whoever is in a room, else start the night's title.
  const openRoomForNight = () => {
    if (live?.partner) {
      trackOurSpace("our_space_partner_joined", { via: "ticket" });
      return router.push(`/room/${encodeURIComponent(live.partner.room_id)}`);
    }
    if (live?.me) return router.push(`/room/${encodeURIComponent(live.me.room_id)}`);
    const night = movieNight;
    const item = night?.item;
    // A file on the other laptop is theirs to start; "Decide later" has nothing to start.
    const meId = data?.linked ? data.me.id : null;
    if (item && !(item.source_type === "file" && item.file_owner_id !== meId)) {
      if (watchNow({ ...item, title: night!.title } as unknown as WatchlistItem)) return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    setPickerOpen(true);
  };

  const showQuestion = () =>
    document.querySelector("[data-question-card]")?.scrollIntoView({ behavior: "smooth", block: "center" });

  const showTicket = () => document.querySelector("[data-movie-ticket]")?.scrollIntoView({ behavior: "smooth", block: "center" });

  const watchTonight = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!live?.partner && !live?.me) setPickerOpen(true);
  };

  const openInvite = (ctx: InviteContext | null) => {
    if (isGuest) setGuestOpen(true);
    else setDialog({ open: true, ctx });
  };

  const closeNote = (id: string) => {
    markRead([id])
      .unwrap()
      .catch(() => showError(tErr("generic")));
  };

  let content;
  if (!token || isLoading || (!data && isFetching)) {
    content = (
      <div className="flex min-h-[400px] items-center justify-center rounded-[28px] bg-gradient-to-b from-[#1c1730] to-[#09090c]" aria-busy="true">
        <span className={s.spinner} />
      </div>
    );
  } else if (!data) {
    // Only when there is nothing to show: a failed refresh keeps the page it already has.
    content = (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <b className="text-lg">{t("loadFailed")}</b>
        <span className="text-sm text-[#a39da7]">
          {ourSpaceErrorType(error) === "NETWORK" ? tErr("network") : tErr("generic")}
        </span>
        <button
          type="button"
          className={s.ghostBtn}
          // The sidebar's linked check may have failed too, so refresh both.
          onClick={() => dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceStatus"]))}
        >
          {t("tryAgain")}
        </button>
      </div>
    );
  } else if (data.linked) {
    content = (
      <>
        <OurSpaceHero
          mode="linked"
          me={data.me}
          partner={data.partner}
          linkedAt={data.couple.linked_at}
          partnerLive={Boolean(live?.partner)}
          bell={
            <OurSpaceBell
              unread={unread}
              partner={data.partner}
              live={live ?? data.live}
              // The picker belongs to the idle button; with a room going, the live bar is the way in.
              onWatch={() => {
                if (!live?.partner && !live?.me) setPickerOpen(true);
              }}
              onOpenTitle={(id) => setWatchlist({ kind: "list", highlight: id, fresh: true })}
              onOpenDate={(key) => setDateFocus((f) => ({ key, n: (f?.n ?? 0) + 1, from: "bell" }))}
              onOpenMemory={(id) => {
                if (data.memories.some((m) => m.id === id)) {
                  setMemoryFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }));
                } else {
                  setAllMemoriesFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }));
                  setAllMemories(true);
                }
              }}
              onOpenMovieNight={showTicket}
              onOpenQuestion={showQuestion}
            />
          }
          action={
            <LiveControl
              live={live ?? data.live}
              me={data.me}
              partner={data.partner}
              todaySeconds={data.streak.today_seconds}
              pickerOpen={pickerOpen}
              onPickerChange={setPickerOpen}
            />
          }
        />
        {data.accepted_notice ? (
          <div>
            <Notice
              title={t("notices.acceptedTitle", { name: firstName(data.partner.name) })}
              body={t("notices.acceptedBody")}
              onClose={() => closeNote(data.accepted_notice!.id)}
            />
          </div>
        ) : null}
        <OurSpaceExamples
          onTap={openFeature}
          myName={myName}
          myPhoto={myPhoto}
          playTogether={<PlayTogether />}
          streak={<StreakCard streak={data.streak} />}
          memories={
            data.memories.length || freshMemory ? (
              <MemoriesRow
                memories={data.memories}
                totalSeconds={data.hours.total_seconds}
                meId={data.me.id}
                partnerName={data.partner.name}
                photos={{
                  me: data.me.photo_thumb_url || data.me.photo_url,
                  partner: data.partner.photo_thumb_url || data.partner.photo_url,
                  myName: data.me.name,
                }}
                fresh={freshMemory}
                focus={memoryFocus}
                onAdd={() => setAddingMemory(true)}
                onSeeAll={() => setAllMemories(true)}
              />
            ) : undefined
          }
          upNext={
            // Optional so the page still works against a guardian without the watchlist yet.
            data.watchlist && (data.watchlist.counts.active > 0 || data.watchlist.counts.watched > 0) ? (
              <UpNext
                page={data.watchlist}
                me={data.me}
                partner={data.partner}
                onOpen={setWatchlist}
                onMovieNight={data.movie_night !== undefined ? (item) => setMovieView({ kind: "plan", item }) : undefined}
              />
            ) : undefined
          }
          dates={
            data.dates ? (
              <DatesSection
                dates={data.dates}
                me={data.me}
                partner={data.partner}
                focus={dateFocus}
                onOpen={setDatesView}
                onWatch={watchTonight}
              />
            ) : undefined
          }
          visit={(() => {
            const next = data.dates?.items.find((i) => i.kind === "visit");
            return next ? <VisitCard visit={next} onOpen={setDatesView} /> : undefined;
          })()}
          question={<QuestionCard me={data.me} partner={data.partner} onAsk={(idea) => setAsking({ idea: idea ?? null })} />}
          ticketFoot={<TicketPlanLine />}
          movieNight={
            movieNight ? (
              <MovieNightTicket
                night={movieNight}
                me={data.me}
                partner={data.partner}
                partnerInRoom={Boolean(live?.partner)}
                onOpen={() => setMovieView({ kind: "night" })}
                onRoom={openRoomForNight}
              />
            ) : undefined
          }
        />
        <WatchlistWindow
          view={watchlist}
          onChange={setWatchlist}
          me={data.me}
          partner={data.partner}
          onMovieNight={data.movie_night !== undefined ? (item) => setMovieView({ kind: "plan", item }) : undefined}
        />
        <AskQuestionWindow
          open={asking !== null}
          idea={asking?.idea ?? null}
          onClose={() => setAsking(null)}
          partner={data.partner}
        />
        <MovieNightWindow
          view={movieView}
          onChange={setMovieView}
          night={movieNight}
          me={data.me}
          partner={data.partner}
          titles={(data.watchlist?.items ?? []).filter((i) => i.status === "active")}
          onRoom={openRoomForNight}
        />
        {data.dates ? (
          <DatesWindow
            view={datesView}
            onChange={setDatesView}
            dates={data.dates}
            me={data.me}
            partner={data.partner}
            onSaved={(key) => setDateFocus((f) => ({ key, n: (f?.n ?? 0) + 1, from: "save" }))}
          />
        ) : null}
        <MemoriesWindow
          open={allMemories}
          onClose={() => {
            setAllMemories(false);
            setAllMemoriesFocus(null);
          }}
          onAdd={() => setAddingMemory(true)}
          meId={data.me.id}
          partnerName={data.partner.name}
          photos={{
            me: data.me.photo_thumb_url || data.me.photo_url,
            partner: data.partner.photo_thumb_url || data.partner.photo_url,
            myName: data.me.name,
          }}
          fresh={freshMemory}
          focus={allMemoriesFocus}
        />
        <AddMemoryWindow
          open={addingMemory}
          onClose={() => setAddingMemory(false)}
          onSaved={(memory) => {
            setAddingMemory(false);
            setFreshMemory(memory);
          }}
          partnerName={data.partner.name}
          totalSeconds={data.hours.total_seconds}
        />
        {freshMemory ? <AddedToast memory={freshMemory} partnerName={data.partner.name} onDone={endFresh} /> : null}
      </>
    );
  } else {
    const invite = data.invite;
    content = (
      <>
        {invite ? (
          <OurSpaceHero
            mode="waiting"
            myName={myName}
            myPhoto={myPhoto}
            myCountry={data.my_country}
            invite={invite}
            onOpen={() => openInvite(null)}
            onCancel={async () => {
              try {
                await cancelInvite(invite.id).unwrap();
                showSuccess(tInv("cancelled"));
              } catch (e) {
                // Already accepted (or gone): the page reloads itself and shows what happened.
                if (ourSpaceErrorType(e) !== "INVITE_NOT_FOUND") showError(tErr("generic"));
              }
            }}
          />
        ) : (
          <OurSpaceHero mode="empty" myName={myName} myPhoto={myPhoto} myCountry={data.my_country} onLink={() => openInvite(null)} />
        )}
        {data.room_request ? (
          <div>
            <RoomRequestNotice request={data.room_request} />
          </div>
        ) : null}
        {data.unlinked_notice ? (
          <div>
            <Notice
              title={t("notices.unlinkedTitle", { name: firstName(data.unlinked_notice.partner_name) })}
              body={t("notices.unlinkedBody")}
              onClose={() => closeNote(data.unlinked_notice!.id)}
            />
          </div>
        ) : null}
        <OurSpaceExamples
          onTap={(ctx) => openInvite(ctx)}
          myName={myName}
          myPhoto={myPhoto}
          playTogether={<PlayTogether />}
        />
        <InviteDialog
          open={dialog.open}
          context={dialog.ctx}
          invite={invite}
          onClose={() => setDialog((d) => ({ ...d, open: false }))}
        />
        <GuestSignInModal
          open={guestOpen}
          onClose={() => setGuestOpen(false)}
          onAuthenticated={() => setDialog({ open: true, ctx: null })}
          title={tInv("guestTitle")}
          description={tInv("guestBody")}
          nextStepText={tInv("guestNext")}
        />
      </>
    );
  }

  // Scrolls itself with the scrollbar at the window edge, like the other dashboard pages.
  return (
    <div className={`${ourSpaceFontVars} ${dashPageContentWrapClass} flex flex-col gap-6 text-[#f6f4f2]`}>{content}</div>
  );
}
