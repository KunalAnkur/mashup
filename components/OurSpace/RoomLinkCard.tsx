"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { LuCheck, LuHeart } from "react-icons/lu";
import { ourSpaceEnabled } from "@/constants/common";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackOurSpace } from "@/lib/analytics";
import type { AppDispatch, RootState } from "@/lib/store";
import {
  ourSpaceApi,
  ourSpaceErrorType,
  useAcceptRoomLinkMutation,
  useCancelRoomLinkMutation,
  useDismissRoomLinkMutation,
  useGetOurSpaceStatusQuery,
  useGetRoomLinkQuery,
  useRequestRoomLinkMutation,
  type RoomLink,
  type RoomRequest,
} from "@/lib/store/api/ourSpaceApi";
import { showError } from "@/utils/toast";
import OurSpaceAvatar from "./OurSpaceAvatar";
import { firstName } from "./format";

/**
 * Phase 7 · link while you watch (canvas page 18). Two people who aren't linked watch together:
 * after 2 minutes a small card drops into the room's chat for each of them, and the other
 * person's row on the People tab gets a Link button. guardian decides when (exactly two people,
 * both signed in, neither linked, 2 minutes, no "Not now"); this file only shows it.
 */

const POLL_MS = 15000;

/** The card's state for this room, shared by the chat card and the People tab button. */
export function useRoomLink() {
  const { roomId, isJoined } = useRoomContext();
  const auth = useSelector((state: RootState) => state.auth);
  const signedIn = ourSpaceEnabled && auth.isAuthenticated && !auth.user?.isGuestUser;
  const { data: status } = useGetOurSpaceStatusQuery(undefined, { skip: !signedIn });

  // Only someone who isn't linked when the room opens can be offered a link; once "You're
  // linked" shows, it stays as it is and the asking stops.
  const [watching, setWatching] = useState<boolean | null>(null);
  const [linked, setLinked] = useState<LinkedView | null>(null);
  useEffect(() => {
    if (watching === null && status) setWatching(!status.linked);
  }, [status, watching]);

  const { data } = useGetRoomLinkQuery(roomId ?? "", {
    skip: !signedIn || !roomId || !isJoined || !watching || linked !== null,
    pollingInterval: POLL_MS,
  });
  const dispatch = useDispatch<AppDispatch>();
  // Who said yes, for the chat line: the other person if I had asked, otherwise me.
  const before = useRef<RoomLink["state"]>("none");
  useEffect(() => {
    if (!data || data.state === "linked") return;
    // "Request sent" gone with no "You're linked": the other person may have accepted from Our
    // space, away from the room. Ask again, so Leave knows where to go.
    if (before.current === "sent" && data.state === "none") {
      dispatch(ourSpaceApi.util.invalidateTags(["OurSpaceStatus"]));
    }
    before.current = data.state;
  }, [data, dispatch]);
  const me = auth.user?.username || auth.user?.name || "";
  const withAccepter = (view: Extract<RoomLink, { state: "linked" }>): LinkedView => ({
    ...view,
    accepter: before.current === "sent" ? view.other.username : me,
  });
  useEffect(() => {
    if (data?.state !== "linked" || linked) return;
    setLinked(withAccepter(data));
    // Linked by the other person's Accept: this page learns it here. Leave goes to Our space now.
    dispatch(ourSpaceApi.util.invalidateTags(["OurSpace", "OurSpaceStatus"]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- withAccepter reads the ref on purpose
  }, [data, linked, dispatch]);

  const view: RoomCardView =
    linked ?? (data?.state === "linked" ? withAccepter(data) : data) ?? { state: "none" };
  return { view, roomId: roomId ?? null };
}

/** "You're linked" also says who said yes, as a line in the chat. */
type LinkedView = Extract<RoomLink, { state: "linked" }> & { accepter: string };
type RoomCardView = Exclude<RoomLink, { state: "linked" }> | LinkedView;

function useRoomLinkActions(roomId: string | null) {
  const t = useTranslations("ourSpace.roomLink");
  const [request, requesting] = useRequestRoomLinkMutation();
  const [accept, accepting] = useAcceptRoomLinkMutation();
  const [cancel, cancelling] = useCancelRoomLinkMutation();
  const [dismiss] = useDismissRoomLinkMutation();
  const busy = requesting.isLoading || accepting.isLoading || cancelling.isLoading;

  const fail = (error: unknown) => {
    const type = ourSpaceErrorType(error);
    showError(type === "INVITE_UNAVAILABLE" || type === "INVITE_EXPIRED" ? t("gone") : t("failed"));
  };

  return {
    busy,
    async link(from: "chat" | "people") {
      if (!roomId) return;
      try {
        await request(roomId).unwrap();
        trackOurSpace("our_space_room_link_requested", { from });
      } catch (error) {
        fail(error);
      }
    },
    async accept(id: string) {
      try {
        await accept({ id, roomId }).unwrap();
      } catch (error) {
        fail(error);
      }
    },
    async cancel(id: string) {
      if (!roomId) return;
      try {
        await cancel({ id, roomId }).unwrap();
      } catch (error) {
        fail(error);
      }
    },
    notNow(userId: string, requestId?: string) {
      dismiss({ userId, requestId, roomId }).catch(() => undefined);
    },
  };
}

const btn =
  "inline-flex h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300";
const goBtn = `${btn} flex-1 bg-gradient-to-r from-[#e04f6c] via-[#d24bb0] to-[#c14fd8] text-white hover:brightness-110`;
const softBtn = `${btn} bg-white/[0.08] text-[#ececee] hover:bg-white/[0.13]`;

/** The card in the chat. Renders nothing when there is nothing to offer. */
export function RoomLinkCard({ view, roomId }: { view: RoomCardView; roomId: string | null }) {
  const t = useTranslations("ourSpace.roomLink");
  const me = useSelector((state: RootState) => state.auth.user);
  const actions = useRoomLinkActions(roomId);

  // A press swaps the buttons (Link → Cancel): keep keyboard focus in the card, not lost on the page.
  const box = useRef<HTMLDivElement>(null);
  const focusInside = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || !focusInside.current) return;
    // Only when focus was really lost (the pressed button is gone), never taken from elsewhere.
    if (document.activeElement && document.activeElement !== document.body) return;
    (el.querySelector<HTMLElement>("button:not([disabled])") ?? el).focus();
  }, [view.state]);

  if (view.state === "none") return null;
  const name = firstName(view.other.name);
  const avatar = (who: { name: string; photo_url: string | null | undefined }, size = 30) => (
    <OurSpaceAvatar name={who.name} photoUrl={who.photo_url} size={size} />
  );

  const card = (
    <div
      ref={box}
      tabIndex={-1}
      onFocus={() => (focusInside.current = true)}
      onBlur={(e) => {
        // Moving to something else on the page; a button that vanished leaves relatedTarget null.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) focusInside.current = false;
      }}
      role="region"
      aria-label={
        view.state === "linked"
          ? t("linkedTitle")
          : view.state === "asked"
            ? t("askedTitle", { name })
            : view.state === "sent"
              ? t("sentTitle")
              : t("askTitle", { name })
      }
      className="mx-0.5 my-1.5 rounded-2xl bg-[linear-gradient(160deg,rgba(244,114,182,.14),rgba(168,85,247,.08)_70%,rgba(18,18,20,.9))] px-3.5 pb-3 pt-3.5 text-start text-[#f4f4f5] shadow-[inset_0_0_0_1px_rgba(244,114,182,.22)] outline-none"
    >
      {view.state === "linked" ? (
        <div className="text-center" aria-live="polite">
          <div className="text-[26px] leading-none" aria-hidden="true">
            🎉
          </div>
          <b className="mt-1.5 block text-[15px]">{t("linkedTitle")}</b>
          <p className="mt-1 text-[12.5px] leading-[1.45] text-[#c9b5c2]">{t("linkedBody")}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2.5">
            {view.state === "ask" ? (
              <span className="flex shrink-0">
                {avatar({ name: me?.name || me?.username || "?", photo_url: me?.profile })}
                <span className="-ms-2.5 rounded-full shadow-[0_0_0_2px_#17121a]">{avatar(view.other)}</span>
              </span>
            ) : view.state === "asked" ? (
              avatar(view.other)
            ) : (
              <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-pink-300">
                <LuHeart size={15} aria-hidden="true" />
              </span>
            )}
            <b className="min-w-0 text-[14px] leading-tight" aria-live="polite">
              {view.state === "ask"
                ? t("askTitle", { name })
                : view.state === "asked"
                  ? t("askedTitle", { name })
                  : t("sentTitle")}
            </b>
          </div>
          <p className="mt-[7px] text-[12.5px] leading-[1.45] text-[#c9b5c2]">
            {view.state === "ask" ? t("askBody") : view.state === "asked" ? t("askedBody") : t("sentBody", { name })}
          </p>
          <div className="mt-3 flex gap-2">
            {view.state === "ask" ? (
              <>
                <button type="button" className={goBtn} disabled={actions.busy} onClick={() => actions.link("chat")}>
                  <LuHeart size={13} aria-hidden="true" />
                  {t("link", { name })}
                </button>
                <button type="button" className={softBtn} onClick={() => actions.notNow(view.other.id)}>
                  {t("notNow")}
                </button>
              </>
            ) : view.state === "asked" ? (
              <>
                <button
                  type="button"
                  className={goBtn}
                  disabled={actions.busy}
                  onClick={() => actions.accept(view.request_id)}
                >
                  <LuCheck size={13} aria-hidden="true" />
                  {t("accept")}
                </button>
                <button
                  type="button"
                  className={softBtn}
                  onClick={() => actions.notNow(view.other.id, view.request_id)}
                >
                  {t("notNow")}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={softBtn}
                disabled={actions.busy}
                onClick={() => actions.cancel(view.request_id)}
              >
                {t("cancel")}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
  if (view.state !== "linked") return card;
  return (
    <>
      <div className="flex justify-center py-0.5">
        <div className="inline-flex items-center gap-1.5 text-[11px]">
          <LuHeart size={11} className="text-pink-300" aria-hidden="true" />
          <span className="font-medium text-pink-300">{view.accepter}</span>
          <span className="text-white/35">{t("acceptedLine")}</span>
        </div>
      </div>
      {card}
    </>
  );
}

/** The small button on the other person's row in the People tab, while the card's offer holds. */
export function RoomLinkChip({ username }: { username: string | undefined }) {
  const t = useTranslations("ourSpace.roomLink");
  const { view, roomId } = useRoomLink();
  const actions = useRoomLinkActions(roomId);
  if (!username || view.state === "none" || view.state === "linked" || view.other.username !== username) return null;
  const name = firstName(view.other.name);
  const chip =
    "inline-flex h-[26px] shrink-0 items-center gap-[5px] whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-300";

  if (view.state === "sent") {
    return (
      <span className={`${chip} bg-white/[0.06] text-white/55`}>
        <LuCheck size={12} aria-hidden="true" />
        {t("chipSent")}
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={actions.busy}
      aria-label={view.state === "asked" ? t("accept") : t("chipLabel", { name })}
      onClick={() => (view.state === "asked" ? actions.accept(view.request_id) : actions.link("people"))}
      className={`${chip} bg-pink-400/[0.14] text-pink-300 hover:bg-pink-400/[0.22] disabled:opacity-60`}
    >
      {view.state === "asked" ? <LuCheck size={12} aria-hidden="true" /> : <LuHeart size={12} aria-hidden="true" />}
      {view.state === "asked" ? t("accept") : t("chip")}
    </button>
  );
}

/**
 * On the Our space page before linking: "Maya wants to link with you", asked in a room. Accept
 * links them; Not now puts this request off everywhere (guardian stops sending it).
 */
export function RoomRequestNotice({ request }: { request: RoomRequest }) {
  const t = useTranslations("ourSpace.roomLink");
  const [accept, accepting] = useAcceptRoomLinkMutation();
  const [dismiss] = useDismissRoomLinkMutation();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  const name = firstName(request.from.name);

  return (
    <div
      role="region"
      aria-label={t("pageTitle", { name })}
      className="relative flex items-start gap-3 rounded-[22px] bg-[#16121b] px-5 py-4 shadow-[inset_0_0_0_1px_rgba(244,114,182,.25)] sm:mx-2"
    >
      <OurSpaceAvatar name={request.from.name} photoUrl={request.from.photo_url} size={36} />
      <div className="min-w-0 flex-1">
        <b className="block text-[15px]">{t("pageTitle", { name })}</b>
        <span className="text-[13.5px] text-[#b7b2ba]">{t("pageBody")}</span>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={`${goBtn} flex-none px-5`}
            disabled={accepting.isLoading}
            onClick={async () => {
              try {
                await accept({ id: request.id, roomId: null }).unwrap();
              } catch (error) {
                const type = ourSpaceErrorType(error);
                showError(type === "INVITE_UNAVAILABLE" || type === "INVITE_EXPIRED" ? t("gone") : t("failed"));
              }
            }}
          >
            <LuCheck size={13} aria-hidden="true" />
            {t("accept")}
          </button>
          <button
            type="button"
            className={softBtn}
            onClick={() => {
              setHidden(true);
              dismiss({ userId: request.from.id, requestId: request.id, roomId: null, place: "page" })
                .unwrap()
                .catch(() => {
                  setHidden(false);
                  showError(t("failed"));
                });
            }}
          >
            {t("notNow")}
          </button>
        </div>
      </div>
    </div>
  );
}
