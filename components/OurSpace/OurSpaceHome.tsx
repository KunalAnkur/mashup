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
import OurSpaceHero from "./OurSpaceHero";
import { LiveControl, MemoriesRow, StreakCard, type MemoryFocus } from "./OurSpaceTogether";
import AddMemoryWindow, { AddedToast } from "./OurSpaceAddMemory";
import { UpNext, WatchlistWindow, type WatchlistView } from "./OurSpaceWatchlist";
import { DatesSection, DatesWindow, VisitCard, type DateFocus, type DatesView } from "./OurSpaceDates";
import { firstName } from "./format";
import s from "./ourSpace.module.css";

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
  useEffect(() => {
    setWaiting(Boolean(data && !data.linked && data.invite));
    // Linked or unlinked since the sidebar last asked: let it catch up.
    if (data && status && data.linked !== status.linked) refetchStatus();
  }, [data, status, refetchStatus]);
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
  // The memory just added: first in the row with a sparkle, and the Undo toast.
  const [freshMemory, setFreshMemory] = useState<OurSpaceMemory | null>(null);
  const [memoryFocus, setMemoryFocus] = useState<MemoryFocus | null>(null);
  const endFresh = useCallback(() => setFreshMemory(null), []);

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
    // No visit yet: the example card's "Add your next visit" opens Add a date on Next visit.
    if (ctx === "visit") setDatesView({ kind: "add", preset: "visit" });
    if (ctx === "dates") setDatesView({ kind: "add" });
    if (ctx === "memories") setAddingMemory(true);
  };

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
              onOpenMemory={(id) => setMemoryFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }))}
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
                fresh={freshMemory}
                focus={memoryFocus}
                onAdd={() => setAddingMemory(true)}
              />
            ) : undefined
          }
          upNext={
            // Optional so the page still works against a guardian without the watchlist yet.
            data.watchlist && (data.watchlist.counts.active > 0 || data.watchlist.counts.watched > 0) ? (
              <UpNext page={data.watchlist} me={data.me} partner={data.partner} onOpen={setWatchlist} />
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
        />
        <WatchlistWindow view={watchlist} onChange={setWatchlist} me={data.me} partner={data.partner} />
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
          <OurSpaceHero mode="empty" myName={myName} myPhoto={myPhoto} onLink={() => openInvite(null)} />
        )}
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
