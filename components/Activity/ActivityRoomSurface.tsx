"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { ActivitySurface, getCatalogEntry, useActivitySession } from "@movmash/arcade-client";
import { gameIdOf } from "@/lib/activity/gameId";
import { takeHandoff } from "@/lib/activity/handoff";
import {
  trackGameEnded,
  trackGameEvent,
  trackGameOpened,
  trackGamePartnerJoined,
  trackGameStarted,
} from "@/lib/analytics/events";
import { ImSpinner2 } from "react-icons/im";
import { LuRotateCcw, LuX } from "react-icons/lu";

import { RootState } from "@/lib/store";
import { useSocket } from "@/context/SocketContext";
import { useRoomContext } from "@/context/RoomContext";
import { useI18n, useTranslations } from "@/i18n/I18nProvider";
import { useRoomMinutes } from "@/hooks/useRoomMinutes";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { roomBarPillButtonClass, roomEmptyPrimaryButtonClass } from "@/components/UI/classTokens";
import { isInvisibleUsername } from "@/utils/invisible";
import { coverOf } from "@/components/Games/cover";
import { PhoneGameBar, PhoneGameMessages } from "@/components/Room/PhoneGameBar";
import { RoomEmptyWave } from "@/components/Room/RoomEmptyScreen";
import RoomInviteCard from "@/components/Room/RoomInviteCard";
import { useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import { useActivityTransport } from "./useActivityTransport";
import { useActivityMedia } from "./useActivityMedia";
import { useActivityPreferences } from "./useActivityPreferences";
import PlaybackBlockedOverlay from "@/components/Container/PlaybackBlockedOverlay";
import { activityDesignTokens } from "./activityTokens";

/**
 * The game, where the video player would otherwise be.
 *
 * Owns exactly one activity session for this room. Everything game-specific lives
 * behind `ActivitySurface` — this file never learns which game is running, and does
 * not import one.
 *
 * Whoever arrives first opens the session and everyone else joins it. The server
 * enforces one activity per room, so a second person pressing start lands in the
 * first one's game rather than opening a rival to it — which means the invite link
 * needs no new behaviour: share it, someone opens it, they land in the game.
 */
export function ActivityRoomSurface({ exitSlot = null }: { exitSlot?: HTMLElement | null }) {
  const { socket } = useSocket();
  const { isJoined, participants } = useRoomContext();
  const { locale } = useI18n();
  const t = useTranslations("games");
  const tGoodbye = useTranslations("room.goodbye");

  const roomState = useSelector((state: RootState) => state.room);
  const authUser = useSelector((state: RootState) => state.auth.user);

  const transport = useActivityTransport(socket);
  const session = useActivitySession({ transport });
  const { removeActivity } = usePlaylistActions();
  const isHost = roomState.host;
  const { isPlaybackBlocked } = useRoomMinutes();

  const me = useMemo(
    () => ({
      userId: authUser?.id ?? "",
      username: authUser?.username ?? authUser?.name ?? "",
    }),
    [authUser],
  );
  // The server never gives them a seat, in any game.
  const onlyWatches = isInvisibleUsername(me.username);

  /**
   * Which game this room was opened for. The synthetic playlist entry created at
   * `/games` carries it; the platform stores it as an opaque string and never
   * interprets it beyond passing it back to arcade.
   */
  const gameId = useMemo(() => gameIdOf(roomState.playlist), [roomState.playlist]);

  /**
   * Null for every game that did not ask for it, which is all of them but one. Built
   * from the manifest rather than from a list here, so a second game needing media is
   * a manifest change and nothing else.
   */
  const media = useActivityMedia(gameId, me.userId);

  /**
   * Settings that follow this player between machines. No capability gates it — a row
   * per game costs nothing and has no plan implications — so every game gets one.
   */
  const preferences = useActivityPreferences(gameId);

  // Two latches, both guarding against the same hazard: `session` is a new object on
  // every state change, so any effect depending on it re-runs while a request is still
  // in flight — and every request below changes state. Without these, each would be an
  // unbounded loop rather than a retry.
  const openedRef = useRef(false);          // one open/resume attempt per connection
  const joiningRef = useRef<string | null>(null); // one join per announced session

  /**
   * Resume first, start second.
   *
   * A reload has no session id to offer, so it asks to join whatever is running in
   * this room — the server hands back the seat this user already had. Only when there
   * is genuinely nothing to resume does the host open a new game, which also stops
   * two people opening two sessions in the same room.
   */
  const openOrJoin = useCallback(async () => {
    if (!gameId || openedRef.current) return;
    // Held for this connection. Every call below changes state, which hands this
    // component a new `session` object and re-runs the effect that called us — so a
    // flag that reopened on *failure* would be an unbounded loop of requests, not a
    // retry. A failure surfaces as an error the player can act on instead. Only a
    // reconnect clears it, in the effect below.
    openedRef.current = true;

    const resumed = await session.join();
    if (resumed) return;

    // "Nothing running here" is the normal answer for a fresh room, not a failure —
    // clear it so the surface shows "waiting" rather than an error nobody caused.
    session.clearError();

    // Someone who only watches waits here until a player opens the game.
    if (onlyWatches) return;

    // Anyone may open one, not only the host. The server turns a start into a join
    // when the room is already playing, so this cannot produce two sessions — and a
    // player who left a finished game and came back gets a fresh board immediately
    // instead of waiting on a host who is sitting on a final score.
    await session.start(gameId);
  }, [gameId, session, onlyWatches]);

  useEffect(() => {
    if (!isJoined || !transport || session.sessionId) return;
    void openOrJoin();
  }, [isJoined, transport, session.sessionId, openOrJoin]);

  /**
   * Recover from a dropped socket — including the server restarting under us.
   *
   * The session id we are holding may mean nothing any more: after a deploy it
   * certainly does not, because the workers that held the board were terminated. But
   * this client cannot tell a two-second blip from a restart, and it does not have to.
   * Forget the session and re-run the resume path; the server is the one that knows.
   *
   *   brief blip      → join() resolves the room's session, we land back in our seat
   *   server restart  → nothing to resume, so the host opens a fresh game
   *
   * Without this the board stays on screen looking perfectly normal while every click
   * is silently dropped, because the grant recorded at join time belonged to a socket
   * that no longer exists.
   */
  const wasJoinedRef = useRef(false);
  useEffect(() => {
    if (isJoined) {
      wasJoinedRef.current = true;
      return;
    }
    if (!wasJoinedRef.current) return;

    wasJoinedRef.current = false;
    openedRef.current = false;
    joiningRef.current = null;
    // Local-only: a `leave` emitted now would be buffered and delivered after we
    // reconnect, ending the session we are about to rejoin.
    session.reset();
  }, [isJoined, session]);

  /**
   * Play another one after the session has ended.
   *
   * Deliberately a new session rather than a rewind of the old one: the game that
   * just ended produced a real result, which has already been reported and stored.
   * Rewinding would either discard that or file two different games under one id.
   *
   * Clearing the session id re-arms the resume effect above, so this needs no request
   * of its own — that effect is the only place a session is opened, and it finds the
   * room's game if someone else got there first.
   */
  const playAgain = useCallback(() => {
    openedRef.current = false;
    joiningRef.current = null;
    session.reset();
  }, [session]);

  // Join whatever somebody else announced.
  //
  // `session` is a fresh object on every state change, so this effect re-runs while a
  // join is still in flight — and `join` itself changes state by setting the phase.
  // Without a latch that is an unbounded loop of join requests.
  useEffect(() => {
    const offered = session.available;
    if (!offered) return;

    // Holding a session id is normally a reason to ignore an announcement — but not
    // when that session has ended. The winner of a forfeit sits on a final board whose
    // id refers to a game the server has already closed; without this they ignore the
    // fresh game their opponent just opened and the two of them wait on each other,
    // one reading "you win" and the other "waiting for an opponent".
    //
    // They have seen the result by now — it is on screen, and this only fires once
    // somebody actually opens the next game.
    if (session.sessionId && session.phase !== "ended") return;

    if (joiningRef.current === offered.sessionId) return;

    // One attempt per announced session, for the same reason as above.
    joiningRef.current = offered.sessionId;
    void session.join(offered.sessionId, { gameId: offered.gameId });
  }, [session]);

  /**
   * Leaving the game for good.
   *
   * Both halves are required and they are not interchangeable. `session.leave()` tells
   * the runtime this player is gone — it evicts the participant, and closes the session
   * once the last one goes (session-manager.ts: everyone.length === 0 -> finish). Only
   * then is the room free to open a different game, because `start` on a room that is
   * already playing is turned into a join of what is already running. `removeActivity()`
   * drops the playlist entry, which is what returns the video surface here and for
   * every guest.
   *
   * Doing only the second — which is what this did at first — leaves the session alive
   * on the server with nobody watching it. The next game picked in this room then
   * resumes that one instead, so choosing a different game reopened the old one.
   */
  /*
   * What a game session looked like, recorded from out here.
   *
   * Out here rather than in each game because a game is a separate, portable package
   * that cannot import an analytics vendor and should not want to. The consequence
   * worth having is that a new game is measured the day it is registered, with no
   * analytics work of its own — and the three events below mean the same thing for all
   * of them, so they can be compared.
   *
   * The pair that matters is `game_opened` against `game_started`: the surface being up
   * is not the same as anybody playing. A session can sit waiting for a second player,
   * and a game that needs a file has not been given one. Everything that goes wrong
   * with a game in its first week lives in that gap.
   */
  const analyticsContext = useMemo(
    () => ({ gameId: gameId ?? "", roomId: roomState.roomId ?? null, isHost }),
    [gameId, roomState.roomId, isHost],
  );

  const openedAtRef = useRef<number | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!gameId) return;
    openedAtRef.current = Date.now();
    startedRef.current = false;
    trackGameOpened({ gameId, roomId: roomState.roomId ?? null, isHost });
    // Deliberately keyed on the game and the room alone. Re-firing this because a
    // re-render changed `isHost` would inflate the top of the funnel with events that
    // describe no new session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, roomState.roomId]);

  useEffect(() => {
    if (!gameId || startedRef.current || session.status !== "active") return;
    startedRef.current = true;
    trackGameStarted({ gameId, roomId: roomState.roomId ?? null, isHost });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, session.status, roomState.roomId]);

  // Once for each room and game, however often the partner's connection drops.
  const partnerSeenRef = useRef("");
  const hasPartner = isJoined && isHost && participants.length > 1;
  useEffect(() => {
    const here = `${roomState.roomId} ${gameId}`;
    if (!gameId || !hasPartner || partnerSeenRef.current === here) return;
    partnerSeenRef.current = here;
    trackGamePartnerJoined({ gameId, roomId: roomState.roomId ?? null, isHost: true });
  }, [gameId, hasPartner, roomState.roomId]);

  /**
   * One ending per session, whether the game finished or the person simply left.
   *
   * Held in a ref and fired from an unmount cleanup because the interesting case —
   * closing the tab on a game you never started — has no render left to observe it.
   */
  const endRef = useRef<(reason: "finished" | "left") => void>(() => {});
  endRef.current = (reason) => {
    if (!gameId || openedAtRef.current === null) return;
    const seconds = Math.round((Date.now() - openedAtRef.current) / 1000);
    openedAtRef.current = null;
    trackGameEnded(
      { gameId, roomId: roomState.roomId ?? null, isHost },
      reason,
      seconds,
      !startedRef.current,
    );
  };

  useEffect(() => {
    if (session.status === "finished") endRef.current("finished");
  }, [session.status]);

  useEffect(() => () => endRef.current("left"), []);

  /** A game's own events, tagged with which game and which room they came from. */
  const analyticsPort = useMemo(
    () => ({
      track: (action: string, properties?: Record<string, string | number | boolean | null>) =>
        trackGameEvent(analyticsContext, action, properties),
    }),
    [analyticsContext],
  );

  /**
   * The cartridge picked on `/games/nes`, for the game to collect once.
   *
   * Stable for the life of this surface: `take` is consuming, so handing the game a
   * new object on every render would not give it a second payload, but it would make
   * anything that depends on the port's identity re-run for no reason.
   */
  const handoffPort = useMemo(() => ({ take: takeHandoff }), []);

  const handleExitGame = useCallback(() => {
    session.leave();
    removeActivity();
  }, [session, removeActivity]);

  /**
   * Release the seat when this surface goes away for any other reason — most
   * importantly on a guest's screen, where the host removing the activity entry
   * unmounts this without anyone pressing anything. Without it the guest stays a
   * participant of a session nobody can see, which keeps it open and makes the host's
   * next pick resume the old game.
   *
   * Unmount only, and only while a session is actually held. A dropped socket does not
   * unmount this component (it flips `isJoined`), which is why this cannot fire on the
   * reconnect path the effect above is careful about.
   */
  const leaveOnUnmountRef = useRef<() => void>(() => {});
  leaveOnUnmountRef.current = () => {
    if (session.sessionId) session.leave();
  };
  useEffect(() => () => leaveOnUnmountRef.current(), []);

  const desktop = useIsDesktopRoom();
  const entry = gameId ? getCatalogEntry(gameId, { locale }) : null;
  const gameName = entry?.title ?? "";
  const cover = entry ? coverOf(entry.presentation) : null;

  /**
   * The room's own controls, outside the board and never over it.
   *
   * On a computer they are in RoomTopBar, and Exit is drawn into its slot from here (`exitSlot`),
   * because leaving has to tell this session. On a phone they are the bar on top (PhoneGameBar), and
   * mic, camera and chat are the bar below (PanelCallSection). Exit is host-only — the playlist is
   * shared state, so returning the surface is not a guest's call.
   *
   * Rendered even when the board is not up yet (choosing a game, waiting on a session), or
   * a host who opened the wrong game would have no way out of it.
   */
  const controls = desktop ? (
    isHost && exitSlot ? (
      createPortal(
        <button type="button" onClick={handleExitGame} className={`${roomBarPillButtonClass} shrink-0 px-3.5 text-sm font-bold`}>
          <LuX size={16} className="shrink-0 text-pink-300" aria-hidden="true" />
          <span className="whitespace-nowrap">{t("room.exitGame")}</span>
        </button>,
        exitSlot,
      )
    ) : null
  ) : (
    <PhoneGameBar name={gameName} cover={cover?.sm ?? cover?.src} onExit={isHost ? handleExitGame : undefined} />
  );

  /** The host alone in front of an empty chair. On a computer the chat offers the same button. */
  const inviteOnPhone = !desktop && participants.length <= 1 && session.status !== "active" && (
    <div className="flex shrink-0 justify-center pb-2">
      <RoomInviteCard underText />
    </div>
  );

  if (!gameId || !session.sessionId) {
    return (
      <div className="flex h-full w-full flex-col">
        {controls}
        <div className="relative min-h-0 flex-1">
          <Centered>
            {!gameId ? (
              <p className="text-sm text-white/50">{t("room.chooseGame")}</p>
            ) : (
              <div className="flex w-full max-w-[340px] flex-col items-center text-center" role={session.error ? "alert" : "status"}>
                {cover && (
                  // eslint-disable-next-line @next/next/no-img-element -- pre-sized webp with its own srcSet
                  <img src={cover.src} srcSet={cover.srcSet} sizes="270px" alt="" className="mb-5 aspect-video w-[min(270px,70%)] rounded-3xl object-cover [@media(max-height:480px)]:hidden" />
                )}
                <h2 className="text-2xl font-bold leading-tight tracking-[-0.02em] text-white [text-wrap:balance]">
                  {t(session.error ? "room.cantOpen" : "room.openingGame", { game: gameName })}
                </h2>
                {session.error ? (
                  <>
                    <p className="mt-2 text-[15px] text-dashTextDim">{t("room.cantOpenHint")}</p>
                    <button type="button" onClick={playAgain} className={`${roomEmptyPrimaryButtonClass} mt-5`}>
                      <LuRotateCcw size={17} aria-hidden="true" />
                      {tGoodbye("tryAgain")}
                    </button>
                  </>
                ) : (
                  <RoomEmptyWave />
                )}
              </div>
            )}
          </Centered>
        </div>
        {inviteOnPhone}
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col">
      {controls}
      {/* min-h-0 so the board is bounded by what is left after the bar, rather than
          overflowing it — a flex child defaults to its content's height. */}
      <div className="relative min-h-0 flex-1">
      {/*
        The session is over — a forfeit, or whatever else the game calls terminal.
        The final board stays on screen underneath, because the result is the point;
        this only adds the way out of it.

        Rendered here rather than by the game: starting a session is a platform act,
        so every game gets this without writing it. A game's own "rematch" is a
        different thing — same session, running score — and games that offer one keep
        it, because a rematch never ends the session.
      */}
      {/*
        The host's daily allowance is spent.
        Rendered here as well as in the video player because a game room has no video
        player — the same room-wide `FORCE_PAUSE_PLAYBACK` sets the flag either way,
        and without this the game simply stops with nothing on screen to explain it.
        Only for a game whose manifest asked for `meter-time`: useRoomMinutes keeps it
        away from the others, also when the minutes were spent on a film before.
      */}
      {isPlaybackBlocked ? <PlaybackBlockedOverlay variant="play" /> : null}

      {session.phase === "ended" ? (
        <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center pb-5">
          <button
            type="button"
            onClick={playAgain}
            className="rounded-full bg-white/10 px-5 py-2 text-sm font-medium text-white/90 backdrop-blur transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            {t("room.playAgain")}
          </button>
        </div>
      ) : null}

      <ActivitySurface
        session={session}
        media={media ?? undefined}
        preferences={preferences}
        handoff={handoffPort}
        analytics={analyticsPort}
        me={me}
        isSpectator={onlyWatches}
        tokens={activityDesignTokens}
        locale={locale}
        fallback={
          <Centered>
            <p className="flex items-center gap-2 text-sm text-white/40">
              <ImSpinner2 className="animate-spin" />
              {t("room.loadingBoard")}
            </p>
          </Centered>
        }
        renderError={(message) => (
          <Centered>
            <p className="max-w-xs text-center text-sm text-rose-300">{message}</p>
          </Centered>
        )}
      />
      {!desktop && <PhoneGameMessages />}
      </div>
      {inviteOnPhone}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="grid h-full w-full place-items-center px-6">{children}</div>;
}

export default ActivityRoomSurface;
