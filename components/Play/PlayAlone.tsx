"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { ImSpinner2 } from "react-icons/im";
import { LuRotateCcw, LuUserPlus } from "react-icons/lu";
import { ActivitySurface, createPracticeTransport, getCatalogEntry, useActivitySession } from "@movmash/arcade-client";

import type { RootState } from "@/lib/store";
import { useI18n, useTranslations } from "@/i18n/I18nProvider";
import { trackCTAClicked } from "@/lib/analytics";
import { trackGameEvent, trackGameOpened } from "@/lib/analytics/events";
import { activityDesignTokens } from "@/components/Activity/activityTokens";
import { useActivityPreferences } from "@/components/Activity/useActivityPreferences";
import { useOpenActivityRoom } from "@/components/Activity/useOpenActivityRoom";
import GuestSignInModal from "@/components/Billing/GuestSignInModal";
import { Logo } from "@/components/UI";
import { dashPrimaryButtonClass, roomEmptyPrimaryButtonClass } from "@/components/UI/classTokens";

/** Opening a room takes a second or two. After this it has failed, and the button works again. */
const OPENING_MS = 12_000;

/**
 * A game, straight away, for somebody who has never been here: no account and no room.
 *
 * The rules run in this browser (`createPracticeTransport`). "Invite your partner" is where
 * the server comes in: hosting needs an account, so it asks for one there and nowhere before,
 * and then opens an ordinary room with this game, like the games page does.
 */
export default function PlayAlone({ gameId }: { gameId: string }) {
  const { locale } = useI18n();
  const t = useTranslations("games");
  const tGoodbye = useTranslations("room.goodbye");
  const user = useSelector((state: RootState) => state.auth.user);
  const canHost = Boolean(user) && !user?.isGuestUser;

  const username = user?.username || user?.name || "";
  const me = useMemo(() => ({ userId: "me", username }), [username]);
  // One game for as long as the page is open: signing in must not throw a match away.
  const [transport] = useState(() => createPracticeTransport(me));
  const session = useActivitySession({ transport });
  const preferences = useActivityPreferences(gameId);
  const openRoom = useOpenActivityRoom();

  const analytics = useMemo(
    () => ({
      track: (action: string, properties?: Record<string, string | number | boolean | null>) =>
        trackGameEvent({ gameId, roomId: null, isHost: true }, action, properties),
    }),
    [gameId],
  );

  const [asking, setAsking] = useState(false);
  const [opening, setOpening] = useState(false);
  const name = getCatalogEntry(gameId, { locale })?.title ?? "";

  const { start } = session;
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackGameOpened({ gameId, roomId: null, isHost: true });
    void start(gameId);
  }, [gameId, start]);

  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(() => setOpening(false), OPENING_MS);
    return () => clearTimeout(timer);
  }, [opening]);

  const open = () => {
    setOpening(true);
    openRoom(gameId);
  };
  const invite = () => {
    trackCTAClicked("play_invite", { game_id: gameId });
    if (canHost) open();
    else setAsking(true);
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-primaryDark">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-3 sm:px-4 [@media(max-height:430px)]:h-11">
        <div className="flex min-w-0 items-center gap-3">
          <Logo size="sm" />
          <h1 className="truncate border-s border-white/15 ps-3 text-sm font-semibold text-white/80 max-sm:sr-only">{name}</h1>
        </div>
        <button type="button" onClick={(event) => {
            // The space bar shoots: it must not press this button again afterwards.
            event.currentTarget.blur();
            invite();
          }} disabled={opening} className={`${dashPrimaryButtonClass} shrink-0 whitespace-nowrap max-sm:px-4 [@media(max-height:430px)]:h-8`}>
          {opening ? <ImSpinner2 className="animate-spin" aria-hidden="true" /> : <LuUserPlus size={16} aria-hidden="true" />}
          {t(opening ? "tryOut.opening" : "tryOut.invite")}
        </button>
      </header>

      <main className="relative min-h-0 flex-1">
        {session.error && !session.sessionId ? (
          <div className="grid h-full place-items-center px-6 text-center" role="alert">
            <div>
              <h2 className="text-2xl font-bold text-white">{t("room.cantOpen", { game: name })}</h2>
              <p className="mt-2 text-[15px] text-dashTextDim">{t("room.cantOpenHint")}</p>
              <button type="button" onClick={() => void start(gameId)} className={`${roomEmptyPrimaryButtonClass} mt-5`}>
                <LuRotateCcw size={17} aria-hidden="true" />
                {tGoodbye("tryAgain")}
              </button>
            </div>
          </div>
        ) : (
          <ActivitySurface
            session={session}
            preferences={preferences}
            analytics={analytics}
            me={me}
            practice
            tokens={activityDesignTokens}
            locale={locale}
            fallback={
              <div className="grid h-full place-items-center" role="status">
                <p className="flex items-center gap-2 text-sm text-white/50">
                  <ImSpinner2 className="animate-spin" aria-hidden="true" />
                  {t("room.openingGame", { game: name })}
                </p>
              </div>
            }
            renderError={() => <p className="grid h-full place-items-center text-sm text-rose-300">{t("room.cantOpen", { game: name })}</p>}
          />
        )}
      </main>

      <GuestSignInModal
        open={asking}
        onClose={() => setAsking(false)}
        title={t("tryOut.inviteTitle", { game: name })}
        description={t("tryOut.inviteText")}
        onAuthenticated={open}
        hideOffer
      />
    </div>
  );
}
