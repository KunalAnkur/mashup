"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Playlist } from "@/types/storeTypes";
import { ContentSelection } from "@/components/Panel/PlaylistTab/ContentSelection";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
// AFFILIATE GIFT (disabled) — the product shelf under each empty-state screen.
// import ProductCarousel from "@/components/Product/ProductCarousel";
import * as constants from "@/constants";
const logo = constants.assets.logo192;
import { FileReopenCard } from "@/components/FileShare/FileReopenCard";
import { useFileContext } from "@/context/FileContext";
import { useDispatch } from "react-redux";
import { setPlayerActive } from "@/lib/store/slices/roomSlice";
import { LuFolderPlus, LuPlay, LuPlus } from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useTranslations } from "@/i18n/I18nProvider";
import { RoomEmptyScreen, RoomEmptyWave } from "@/components/Room/RoomEmptyScreen";
import { useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import { BrowserAsking, useReopenFile } from "@/components/FileShare/FileReopenCard";
import type { LockedFile } from "@/utils/filePersistence";
import { filePlaylistItem, filmName } from "@/utils/filePlaylist";
import { roomEmptyPrimaryButtonClass, roomEmptySecondaryButtonClass } from "@/components/UI/classTokens";

// ─── Types ────────────────────────────────────────────────────────────────────

type StreamPlayerEmptyStateProps = {
    isHost: boolean;
    hostLeft: boolean;
    playlist?: Playlist[];
    isInitialized: boolean;
};

/**
 *? ─── Main Component ───────────────────────────────────────────────────────────
 ** Render decision tree:
 ** 0. host's film needs a click    → <FileReopenCard /> (after a refresh)
 ** 1. isLoading === true           → <LoadingScreen />
 ** 2. hostLeft && !isHost          → <HostLeftScreen />
 ** 3. isHost && playlist.length=0  → <HostEmptyPlaylistScreen />
 ** 4. isHost && playlist.length>0  → <HostPreparingScreen />
 ** 5. !isHost (viewer waiting)     → <ViewerWaitingScreen />
 *? ─────────────────────────────────────────────────────────────────────────────
 */
const StreamPlayerEmptyState = ({
    isHost,
    hostLeft,
    isInitialized,
    playlist = [],
}: StreamPlayerEmptyStateProps) => {
    const t = useTranslations("room.empty");
    // The picture version is for computers; a phone has no room for it and keeps the short one.
    const desktop = useIsDesktopRoom();
    const { participants } = useRoomContext();
    // Kept after the host has gone, so the goodbye can still say who left.
    const host = participants.find((person) => person.host);
    const currentHostName = (host?.name || host?.username || "").split(" ")[0];
    const [hostName, setHostName] = useState(currentHostName);
    if (currentHostName && currentHostName !== hostName) setHostName(currentHostName);
    const [isLoading, setIsLoading] = useState(true);
    const [contentVisible, setContentVisible] = useState(false);

    const isHostWithoutPlaylist = isHost && playlist.length === 0;
    const { addPlaylistContent, handleScreenShareStopped, replaceContent } = usePlaylistActions();
    const { lockedFiles, requestFilePicker, files, setFiles, removeFile } = useFileContext();
    const selectedItem = playlist.find((item) => item.selected);
    const lockedFilm = isHost && selectedItem?.source === "file" ? lockedFiles.find((f) => f.id === selectedItem.id) : undefined;
    const dispatch = useDispatch();
    useEffect(() => {
        dispatch(setPlayerActive(false));
        return () => {
            dispatch(setPlayerActive(true))
        }
    }, [dispatch, setPlayerActive])
    useEffect(() => {
        if (isHostWithoutPlaylist || (hostLeft && !isHost)) {
            setIsLoading(false);
            setContentVisible(true);
            return;
        }
        const loaderTimer = setTimeout(() => setIsLoading(false), 2200);
        const contentTimer = setTimeout(() => setContentVisible(true), 2500);
        return () => {
            clearTimeout(loaderTimer);
            clearTimeout(contentTimer);
        };
    }, [hostLeft, isHost, isHostWithoutPlaylist]);

    if (lockedFilm) {
        const chooseAnother = async () => {
            const [picked] = await requestFilePicker(true).catch(() => []);
            if (!picked) return;
            await removeFile(lockedFilm.id);
            await setFiles([...files.map((f) => ({ ...f, selected: false })), { ...picked, selected: true }]);
            replaceContent(
                lockedFilm.id,
                filePlaylistItem(
                    { id: picked.id, name: picked.file.name, onlyAudio: picked.onlyAudio },
                    { selected: true }
                )
            );
        };
        if (desktop) return <DesktopReopen key={lockedFilm.id} film={lockedFilm} onChooseAnother={chooseAnother} />;
        return <FileReopenCard key={lockedFilm.id} film={lockedFilm} onChooseAnother={chooseAnother} />;
    }

    const leftBody = hostName ? t("leftBy", { name: hostName }) : t("left");
    const waitBody = isInitialized ? t("readyBody") : hostName ? t("waitFor", { name: hostName }) : t("waitBody");

    if (desktop) {
        if (isLoading) {
            return (
                <RoomEmptyScreen art="reel">
                    <div className="h-1 w-[180px] overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                        <div className="h-full w-full origin-left animate-[roomOpening_2.2s_ease-out_forwards] rounded-full bg-secondary rtl:origin-right" />
                    </div>
                    <p className="mt-4 text-[17px] text-dashTextDim" role="status">{t("opening")}</p>
                </RoomEmptyScreen>
            );
        }
        if (hostLeft && !isHost) {
            return (
                <RoomEmptyScreen art="popcorn" title={t("leftTitle")} accent={t("leftAccent")} body={`${leftBody} ${t("leftHint")}`}>
                    <Link href="/" className={`${roomEmptyPrimaryButtonClass} mt-6`}>
                        <LuPlus size={19} aria-hidden="true" />
                        {t("newRoom")}
                    </Link>
                </RoomEmptyScreen>
            );
        }
        if (isHostWithoutPlaylist) {
            return (
                <RoomEmptyScreen art="seats" title={t("emptyTitle")} accent={t("emptyAccent")} body={t("emptyBody")}>
                    <div className="mt-6 w-full max-w-[642px]">
                        <ContentSelection variant="hero" onAddContent={addPlaylistContent} onScreenShareStopped={handleScreenShareStopped} />
                    </div>
                </RoomEmptyScreen>
            );
        }
        if (isHost) {
            return (
                <RoomEmptyScreen art="projector" title={t("prepTitle")} accent={t("prepAccent")} body={t("prepBody")}>
                    <RoomEmptyWave />
                </RoomEmptyScreen>
            );
        }
        return (
            <RoomEmptyScreen art="curtain" title={t("waitTitle")} accent={t("waitAccent")} body={waitBody}>
                {isInitialized && <RoomEmptyWave />}
            </RoomEmptyScreen>
        );
    }

    if (isLoading) return <LoadingScreen />;

    if (hostLeft && !isHost) {
        return <HostLeftScreen message={leftBody} contentVisible={contentVisible} />;
    }

    if (isHostWithoutPlaylist) {
        return (
            <HostEmptyPlaylistScreen
                contentVisible={contentVisible}
                onAddContent={addPlaylistContent}
                onScreenShareStopped={handleScreenShareStopped}
            />
        );
    }

    if (isHost) return <HostPreparingScreen contentVisible={contentVisible} />;

    return <ViewerWaitingScreen contentVisible={contentVisible} isInitialized={isInitialized} body={waitBody} />;
};

/** After a refresh, when the browser wants a click before it opens the film again (computers). */
const DesktopReopen = ({ film, onChooseAnother }: { film: LockedFile; onChooseAnother: () => void }) => {
    const t = useTranslations("room.empty");
    const tStream = useTranslations("stream");
    const { reopen, isAsking } = useReopenFile();
    return (
        <RoomEmptyScreen
            art="reel"
            title={t("backTitle")}
            accent={t("backAccent")}
            body={<bdi className="line-clamp-2 break-words">{filmName(film.name)}</bdi>}
        >
            {isAsking && <BrowserAsking />}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={() => reopen(film.id)} disabled={isAsking} className={roomEmptyPrimaryButtonClass}>
                    <LuPlay size={18} className="fill-current" aria-hidden="true" />
                    {tStream("fileOpenAgain")}
                </button>
                <button type="button" onClick={onChooseAnother} disabled={isAsking} className={roomEmptySecondaryButtonClass}>
                    <LuFolderPlus size={18} aria-hidden="true" />
                    {tStream("fileChooseAnother")}
                </button>
            </div>
        </RoomEmptyScreen>
    );
};

// ─── Screen Components (phones) ────────────────────────────────────────────────────────

const LoadingScreen = () => (
    <ScreenShell shellClassName="sp-shell--loading">
        <GlobalStyles />
        <div className="sp-loader">
            {/* Concentric scanner rings */}
            <div className="sp-rings">
                <span className="sp-ring sp-ring--1" />
                <span className="sp-ring sp-ring--2" />
                <span className="sp-ring sp-ring--3" />
                {/* Logo at center */}
                <div className="sp-logo-wrap">
                    <Image src={logo} alt="Logo" width={36} height={36} className="sp-logo-img" />
                </div>
            </div>

            {/* Segmented progress bar */}
            <div className="sp-progress">
                <div className="sp-progress-fill" />
            </div>

            <p className="sp-loading-label"><EmptyText k="opening" /></p>
        </div>
    </ScreenShell>
);

// ─────────────────────────────────────────────────────────────────────────────

const HostLeftScreen = ({
    message,
    contentVisible,
}: {
    message: string;
    contentVisible: boolean;
}) => (
    // AFFILIATE GIFT (disabled): bottom={<ProductCarousel placement="host-left" />}
    <ScreenShell>
        <GlobalStyles />
        <FadeInContent visible={contentVisible}>
            {/* Logo mark with a subtle "ended" indicator */}
            <BrandMark variant="ended" />

            <div className="sp-chip sp-chip--host-left"><EmptyText k="ended" /></div>

            <h2 className="sp-heading">
                <EmptyText k="leftTitle" /> <span className="sp-accent"><EmptyText k="leftAccent" /></span>
            </h2>

            <p className="sp-body">{message}</p>

            <p className="sp-hint sp-hint--host-left"><EmptyText k="leftHint" /></p>

            <Link href="/" className="sp-cta-btn sp-cta-btn--host-left">
                <EmptyText k="newRoom" />
                <svg className="rtl:rotate-180" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
            </Link>
        </FadeInContent>
    </ScreenShell>
);

// ─────────────────────────────────────────────────────────────────────────────

const HostEmptyPlaylistScreen = ({
    contentVisible,
    onAddContent,
    onScreenShareStopped,
}: {
    contentVisible: boolean;
    onAddContent: ReturnType<typeof usePlaylistActions>["addPlaylistContent"];
    onScreenShareStopped: ReturnType<typeof usePlaylistActions>["handleScreenShareStopped"];
}) => (
    // AFFILIATE GIFT (disabled): bottom={<ProductCarousel placement="host-empty" />}
    <ScreenShell>
        <GlobalStyles />
        <FadeInContent visible={contentVisible} wide>
            <BrandMark variant="idle" />

            <h2 className="sp-heading">
                <EmptyText k="emptyTitle" /> <span className="sp-accent"><EmptyText k="emptyAccent" /></span>
            </h2>

            <p className="sp-body">
                <EmptyText k="emptyBodyPhone" />
            </p>

            <div className="sp-content-sel">
                {/* hero: the panel's dense 10px toolbar is built for a 272px column and
                    reads as an afterthought out here. Same buttons, same handlers. */}
                <ContentSelection
                    variant="hero"
                    onAddContent={onAddContent}
                    onScreenShareStopped={onScreenShareStopped}
                />
            </div>
        </FadeInContent>
    </ScreenShell>
);

// ─────────────────────────────────────────────────────────────────────────────

const HostPreparingScreen = ({ contentVisible }: { contentVisible: boolean }) => (
    <ScreenShell>
        <GlobalStyles />
        <FadeInContent visible={contentVisible}>
            <BrandMark variant="active" />

            <h2 className="sp-heading">
                <EmptyText k="prepTitle" /> <span className="sp-accent"><EmptyText k="prepAccent" /></span>
            </h2>

            <p className="sp-body"><EmptyText k="prepBody" /></p>

            <AudioWave />

        </FadeInContent>
    </ScreenShell>
);

// ─────────────────────────────────────────────────────────────────────────────

const ViewerWaitingScreen = ({
    contentVisible,
    isInitialized,
    body,
}: {
    contentVisible: boolean;
    isInitialized: boolean;
    body: string;
}) => (
    // AFFILIATE GIFT (disabled): bottom={<ProductCarousel placement="viewer-waiting" />}
    <ScreenShell>
        <GlobalStyles />
        <FadeInContent visible={contentVisible}>
            <BrandMark variant={isInitialized ? "active" : "idle"} />

            <h2 className="sp-heading">
                <EmptyText k="waitTitle" /> <span className="sp-accent"><EmptyText k="waitAccent" /></span>
            </h2>

            <p className="sp-body">
                {body}
            </p>
        </FadeInContent>
    </ScreenShell>
);

const EmptyText = ({ k }: { k: string }) => {
    const t = useTranslations("room.empty");
    return <>{t(k)}</>;
};

// ─── Shared UI Primitives ─────────────────────────────────────────────────────

const ScreenShell = ({
    children,
    bottom,
    shellClassName,
}: {
    children: React.ReactNode;
    bottom?: React.ReactNode;
    shellClassName?: string;
}) => (
    <div className={`sp-shell ${bottom ? "sp-shell--with-shelf" : ""} ${shellClassName ?? ""}`}>
        {children}
        {bottom ? <div className="sp-bottom-slot">{bottom}</div> : null}
    </div>
);

/**
 * Layered brand mark — logo with state-driven halo/indicator ring.
 * variant: "idle" | "active" | "ended"
 */
const BrandMark = ({ variant }: { variant: "idle" | "active" | "ended" }) => (
    <div className={`sp-brand sp-brand--${variant}`}>
        {/* Outer halo */}
        {/* <span className="sp-halo sp-halo--outer" /> */}
        {/* Inner ring */}
        {/* <span className="sp-halo sp-halo--inner" /> */}
        {/* Logo container */}

        <span className="sp-ring sp-ring--1" />
        <span className="sp-ring sp-ring--2" />
        <span className="sp-ring sp-ring--3" />
        <div className="sp-logo-wrap">
            <Image src={logo} alt="Logo" width={42} height={42} className="sp-logo-img" />
        </div>
        {/* State dot */}
        <span className={`sp-dot sp-dot--${variant}`} />
    </div>
);

const FadeInContent = ({
    visible,
    wide = false,
    children,
}: {
    visible: boolean;
    /** Widens the column for a screen whose content is a grid, not a paragraph. */
    wide?: boolean;
    children: React.ReactNode;
}) => (
    <div className={`sp-content${wide ? " sp-content--wide" : ""}`} data-visible={visible}>
        {children}
    </div>
);

/** Animated audio-wave bars (replaces equalizer dots) */
const AudioWave = () => (
    <div className="sp-wave">
        {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="sp-wave-bar" style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
    </div>
);

// ─── All CSS in one place ─────────────────────────────────────────────────────

const GlobalStyles = () => (
    <style>{`
    /* ── Shell ──────────────────────────────────────────────────── */
    .sp-shell {
        position: relative;
        width: 100%; height: 100%;
        background: transparent;
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        min-height: 0;
        padding-left: 8px;
        padding-right: 8px;
        font-family: -apple-system, 'Inter', 'Helvetica Neue', sans-serif;
    }
    .sp-shell--loading {
        align-items: center;
        justify-content: center;
    }
    .sp-shell--with-shelf { padding-bottom: 178px; }
    .sp-bottom-slot {
        position: absolute;
        left: 0; right: 0; bottom: 14px;
        z-index: 15;
        display: flex;
        justify-content: center;
        pointer-events: none;
    }
    .sp-bottom-slot > * { pointer-events: auto; }
    @media (max-width: 1024px) {
        .sp-shell--with-shelf { padding-bottom: 152px; }
        .sp-bottom-slot { bottom: 10px; }
    }
    @media (max-width: 640px) {
        .sp-shell--with-shelf { padding-bottom: 168px; }
        .sp-bottom-slot { bottom: 8px; }
    }
    @media (max-width: 768px) {
        .sp-shell.sp-shell--with-shelf {
            align-items: center;
            padding-top: 0;
        }
        .sp-shell--with-shelf .sp-content {
            max-height: calc(100% - 4px);
            overflow-y: auto;
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
        .sp-shell--with-shelf .sp-content::-webkit-scrollbar { display: none; }
    }
    @media (max-width: 480px) {
        .sp-shell--with-shelf { padding-bottom: 160px; }
        .sp-shell.sp-shell--with-shelf { padding-top: 0; }
    }
    @media (max-height: 760px) {
        .sp-shell {
            align-items: flex-start;
            padding-top: 14px;
        }
        .sp-shell.sp-shell--loading {
            align-items: center;
            padding-top: 0;
        }
        .sp-shell.sp-shell--with-shelf {
            align-items: center;
            padding-top: 0;
        }
        .sp-shell--with-shelf { padding-bottom: 114px; }
        .sp-content {
            max-height: calc(100% - 6px);
            overflow-y: auto;
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
        .sp-content::-webkit-scrollbar { display: none; }
    }
    @media (max-height: 640px) {
        .sp-shell {
            padding-top: 10px;
        }
        .sp-shell.sp-shell--loading {
            padding-top: 0;
        }
        .sp-shell.sp-shell--with-shelf {
            padding-top: 0;
        }
        .sp-shell--with-shelf { padding-bottom: 100px; }
    }

    /* ── Logo image ─────────────────────────────────────────────── */
    .sp-logo-img {
        object-fit: contain; display: block;
        filter: drop-shadow(0 0 12px rgba(139,92,246,.45));
    }

    /* ── Brand mark ─────────────────────────────────────────────── */
    .sp-brand {
        position: relative;
        display: flex; align-items: center; justify-content: center;
        width: 96px; height: 96px;
        margin-bottom: 32px;
    }
    .sp-halo {
        position: absolute; border-radius: 50%;
        border: 1px solid rgba(139,92,246,.22);
    }
    .sp-halo--outer  { width: 96px;  height: 96px; }
    .sp-halo--inner  { width: 72px;  height: 72px; }

    .sp-brand--active .sp-halo--outer {
        animation: haloBreath 2.8s ease-in-out infinite;
    }
    .sp-brand--active .sp-halo--inner {
        animation: haloBreath 2.8s ease-in-out infinite .4s;
    }
    @keyframes haloBreath {
        0%,100% { opacity:.3; transform:scale(1); }
        50%      { opacity:.8; transform:scale(1.06); }
    }

    .sp-brand-logo {
        position: relative; z-index: 2;
        width: 56px; height: 56px;
        background: rgba(255,255,255,.04);
        border: 1px solid rgba(255,255,255,.08);
        border-radius: 14px;
        display: flex; align-items: center; justify-content: center;
        backdrop-filter: blur(8px);
    }

    /* State dot (bottom-right of brand mark) */
    .sp-dot {
        position: absolute; bottom: 6px; right: 6px;
        width: 10px; height: 10px; border-radius: 50%;
        border: 2px solid #09090c;
    }
    .sp-dot--idle   { background: rgba(255,255,255,.25); }
    .sp-dot--active { background: #6ee7b7; animation: dotPulse 1.6s ease-in-out infinite; }
    .sp-dot--ended  { background: rgba(255,255,255,.15); }
    @keyframes dotPulse {
        0%,100% { box-shadow: 0 0 0 0 rgba(110,231,183,.5); }
        50%      { box-shadow: 0 0 0 5px rgba(110,231,183,0); }
    }

    /* ── Content wrapper ────────────────────────────────────────── */
    .sp-content {
        position: relative; z-index: 10;
        display: flex; flex-direction: column;
        align-items: center; text-align: center;
        padding: 0 28px; width: 100%; max-width: 360px; max-height: 100%;
        opacity: 0;
        transform: translateY(16px);
        transition: opacity .55s cubic-bezier(.22,1,.36,1), transform .55s cubic-bezier(.22,1,.36,1);
    }
    /*
     * The empty state is the one screen here that holds a grid rather than a paragraph.
     * 360px is the right measure for the copy and far too narrow for four tiles — it left
     * each one 67px wide, which is where the clipped "hare Scree" came from.
     *
     * The heading and body keep the original width inside it, so widening the column does
     * not stretch a sentence across the surface.
     */
    .sp-content--wide { max-width: 680px; }
    .sp-content--wide .sp-heading,
    .sp-content--wide .sp-body { max-width: 360px; }

    .sp-content[data-visible="true"] {
        opacity: 1; transform: translateY(0);
    }

    /* ── Typography ─────────────────────────────────────────────── */
    .sp-heading {
        font-size: 22px; font-weight: 600;
        line-height: 1.25; letter-spacing: -.02em;
        color: rgba(255,255,255,.88);
        margin: 0 0 10px;
        text-wrap: balance;
    }
    .sp-accent {
        background: linear-gradient(110deg, #c4b5fd 0%, #f9a8d4 60%, #a5f3fc 100%);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        background-clip: text;
    }
    .sp-body {
        font-size: 13.5px; line-height: 1.65;
        color: rgba(255,255,255,.38);
        margin: 0 0 22px;
        text-wrap: balance;
    }
    .sp-hint {
        font-size: 12.5px;
        color: rgba(255,255,255,.26);
        margin: 0 0 16px;
        text-wrap: balance;
    }
    @media (max-width: 768px) {
        .sp-brand {
            display: none;
        }
        .sp-dot {
            bottom: 4px; right: 4px;
        }
        .sp-content {
            max-width: 340px;
            padding: 0 18px;
        }
        .sp-heading {
            font-size: 20px;
            margin-bottom: 8px;
        }
        .sp-body {
            font-size: 12.5px;
            line-height: 1.58;
            margin-bottom: 16px;
        }
        .sp-hint {
            font-size: 11.5px;
            margin-bottom: 12px;
        }
        .sp-shell--with-shelf .sp-brand {
            width: 70px; height: 70px;
            margin-bottom: 10px;
        }
        .sp-shell--with-shelf .sp-heading {
            font-size: 17px;
            margin-bottom: 5px;
            line-height: 1.2;
        }
        .sp-shell--with-shelf .sp-body {
            font-size: 11px;
            line-height: 1.42;
            margin-bottom: 8px;
        }
        .sp-shell--with-shelf .sp-hint {
            font-size: 10px;
            margin-bottom: 7px;
        }
    }
    @media (max-width: 480px) {
        .sp-brand {
            width: 72px; height: 72px;
            margin-bottom: 14px;
        }
        .sp-content {
            max-width: 320px;
            padding: 0 14px;
        }
        .sp-heading { font-size: 18px; }
        .sp-body {
            font-size: 12px;
            line-height: 1.5;
            margin-bottom: 12px;
        }
        .sp-hint {
            font-size: 11px;
            margin-bottom: 10px;
        }
        .sp-shell--with-shelf .sp-brand {
            width: 60px; height: 60px;
            margin-bottom: 8px;
        }
        .sp-shell--with-shelf .sp-heading {
            font-size: 15px;
            margin-bottom: 4px;
        }
        .sp-shell--with-shelf .sp-body {
            font-size: 10px;
            margin-bottom: 7px;
        }
        .sp-shell--with-shelf .sp-hint {
            font-size: 9.5px;
            margin-bottom: 6px;
        }
    }
    @media (max-height: 760px) {
        .sp-brand {
            width: 72px; height: 72px;
            margin-bottom: 12px;
        }
        .sp-heading {
            font-size: 18px;
            margin-bottom: 6px;
        }
        .sp-body {
            margin-bottom: 10px;
        }
        .sp-hint {
            margin-bottom: 8px;
        }
    }
    @media (max-height: 640px) {
        .sp-brand {
            width: 64px; height: 64px;
            margin-bottom: 10px;
        }
        .sp-heading { font-size: 16px; }
        .sp-body {
            font-size: 11.5px;
            line-height: 1.4;
            margin-bottom: 8px;
        }
    }

    /* ── Chip ───────────────────────────────────────────────────── */
    .sp-chip {
        display: inline-flex; align-items: center;
        padding: 4px 12px;
        margin-bottom: 14px;
        border-radius: 100px;
        border: 1px solid rgba(255,255,255,.1);
        background: rgba(255,255,255,.04);
        font-size: 10px; font-weight: 600;
        letter-spacing: .1em; text-transform: uppercase;
        color: rgba(255,255,255,.35);
    }

    /* ── CTA button ─────────────────────────────────────────────── */
    .sp-cta-btn {
        display: inline-flex; align-items: center; gap: 8px;
        padding: 10px 22px;
        border-radius: 10px;
        background: linear-gradient(135deg, #7c3aed 0%, #be185d 100%);
        font-size: 13.5px; font-weight: 600;
        color: #fff; text-decoration: none;
        transition: transform .18s ease, box-shadow .18s ease;
        box-shadow: 0 0 0 1px rgba(255,255,255,.07) inset,
                    0 8px 32px rgba(124,58,237,.28);
    }
    .sp-cta-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 0 1px rgba(255,255,255,.12) inset,
                    0 12px 40px rgba(124,58,237,.4);
    }
    .sp-cta-btn:active { transform: scale(.97); }

    /* ── Audio wave ─────────────────────────────────────────────── */
    .sp-wave {
        display: flex; align-items: center; gap: 4px;
        height: 28px; margin-bottom: 20px;
    }
    .sp-wave-bar {
        display: block;
        width: 3px; height: 10px; border-radius: 2px;
        background: linear-gradient(180deg, #a78bfa 0%, #ec4899 100%);
        animation: waveBar 1.1s ease-in-out infinite;
        transform-origin: center bottom;
    }
    @keyframes waveBar {
        0%,100% { transform: scaleY(.35); opacity:.45; }
        50%      { transform: scaleY(1);   opacity:1;   }
    }

    /* ── Status pill ────────────────────────────────────────────── */
    .sp-pill {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 6px 14px; border-radius: 100px;
        font-size: 11.5px; font-weight: 500;
    }
    .sp-pill--purple {
        background: rgba(139,92,246,.1);
        border: 1px solid rgba(139,92,246,.28);
        color: rgba(216,180,254,.9);
    }
    .sp-pill--green {
        background: rgba(52,211,153,.07);
        border: 1px solid rgba(52,211,153,.22);
        color: rgba(110,231,183,.9);
    }
    .sp-pill-dot {
        width: 6px; height: 6px; border-radius: 50%;
        display: block;
    }
    .sp-pill--purple .sp-pill-dot { background: #a78bfa; animation: dotPulse 1.6s ease-in-out infinite; }
    .sp-pill--green  .sp-pill-dot { background: #34d399; animation: dotPulse 1.6s ease-in-out infinite; }

    /* ── Content selection wrapper ──────────────────────────────── */
    /* Wider than the copy above it: four choices need the room, and the column this sits
       in is capped for readable paragraphs, not for a grid. */
    /* No cap of its own any more: the column it sits in (.sp-content--wide) sets the
       width, so the grid simply fills it. */
    .sp-content-sel { width: 100%; margin: 14px auto 0; }
    @media (max-width: 768px) {
        .sp-chip {
            margin-bottom: 10px;
            padding: 3px 10px;
        }
        .sp-cta-btn {
            padding: 9px 18px;
            font-size: 12.5px;
        }
        .sp-wave {
            margin-bottom: 14px;
        }
        .sp-pill {
            font-size: 11px;
            padding: 5px 12px;
        }
        .sp-content-sel { margin-top: 4px; }
        .sp-shell--with-shelf .sp-content-sel .grid { gap: 6px; }
        .sp-shell--with-shelf .sp-content-sel .grid > button {
            padding: 6px 4px;
            border-radius: 10px;
            gap: 4px;
        }
        .sp-shell--with-shelf .sp-content-sel .grid > button span:last-child {
            font-size: 9px;
            line-height: 1.1;
        }
        .sp-chip.sp-chip--host-left { display: none; }
        .sp-hint.sp-hint--host-left { display: none; }
        .sp-cta-btn.sp-cta-btn--host-left {
            padding: 6px 10px;
            border-radius: 8px;
            gap: 5px;
            font-size: 10.5px;
            box-shadow: 0 0 0 1px rgba(255,255,255,.07) inset,
                        0 6px 18px rgba(124,58,237,.22);
        }
        .sp-cta-btn.sp-cta-btn--host-left svg {
            width: 12px;
            height: 12px;
        }
    }
    @media (max-width: 480px) {
        .sp-pill {
            font-size: 10px;
            padding: 4px 10px;
        }
        .sp-shell--with-shelf .sp-content-sel .grid > button {
            padding: 5px 3px;
        }
        .sp-shell--with-shelf .sp-content-sel .grid > button span:last-child {
            font-size: 8.5px;
        }
        .sp-cta-btn.sp-cta-btn--host-left {
            padding: 5px 9px;
            border-radius: 7px;
            gap: 4px;
            font-size: 10px;
        }
        .sp-cta-btn.sp-cta-btn--host-left svg {
            width: 11px;
            height: 11px;
        }
    }
    @media (max-height: 760px) {
        .sp-chip {
            margin-bottom: 8px;
        }
        .sp-cta-btn {
            padding: 8px 14px;
            font-size: 12px;
        }
        .sp-wave {
            height: 22px;
            margin-bottom: 10px;
        }
    }
    @media (max-height: 640px) {
        .sp-chip {
            font-size: 9px;
            padding: 3px 8px;
        }
        .sp-wave {
            height: 18px;
            margin-bottom: 8px;
        }
        .sp-pill {
            font-size: 9.5px;
            padding: 4px 9px;
        }
    }

    /* ─────────── LOADING SCREEN ──────────────────────────────── */
    .sp-loader {
        position: relative; z-index: 10;
        display: flex; flex-direction: column;
        align-items: center; gap: 20px;
    }

    /* Scanner rings */
    .sp-rings {
        position: relative;
        width: 100px; height: 100px;
        display: flex; align-items: center; justify-content: center;
    }
    .sp-ring {
        position: absolute; border-radius: 50%;
        border: 1px solid transparent;
    }
    .sp-ring--1 {
        width: 100px; height: 100px;
        border-color: rgba(139,92,246,.35);
        animation: scanSpin 2s linear infinite;
        border-top-color: rgba(139,92,246,.85);
    }
    .sp-ring--2 {
        width: 74px; height: 74px;
        border-color: rgba(236,72,153,.2);
        animation: scanSpin 2.8s linear infinite reverse;
        border-right-color: rgba(236,72,153,.7);
    }
    .sp-ring--3 {
        width: 50px; height: 50px;
        border-color: rgba(99,102,241,.15);
        animation: scanSpin 4s linear infinite;
        border-bottom-color: rgba(99,102,241,.5);
    }
    @keyframes scanSpin { to { transform: rotate(360deg); } }

    .sp-logo-wrap {
        position: relative; z-index: 2;
        width: 38px; height: 38px;
        display: flex; align-items: center; justify-content: center;
    }

    /* Segmented progress bar */
    .sp-progress {
        width: 120px; height: 2px;
        background: rgba(255,255,255,.07);
        border-radius: 2px; overflow: hidden;
    }
    .sp-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #7c3aed, #ec4899, #7c3aed);
        background-size: 200%;
        border-radius: 2px;
        animation: progFill 2.2s cubic-bezier(.4,0,.2,1) forwards,
                   progShimmer 1.4s ease-in-out infinite;
    }
    @keyframes progFill    { from{width:0%} to{width:100%} }
    @keyframes progShimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }

    .sp-loading-label {
        font-size: 10.5px; font-weight: 600; letter-spacing: .12em;
        text-transform: uppercase; color: rgba(255,255,255,.22);
        margin: 0;
    }
    @media (max-width: 768px) {
        .sp-loader { gap: 16px; }
        .sp-rings {
            width: 84px; height: 84px;
        }
        .sp-ring--1 {
            width: 84px; height: 84px;
        }
        .sp-ring--2 {
            width: 62px; height: 62px;
        }
        .sp-ring--3 {
            width: 42px; height: 42px;
        }
        .sp-logo-wrap {
            width: 32px; height: 32px;
        }
        .sp-progress { width: 106px; }
    }
    @media (max-width: 480px) {
        .sp-loader { gap: 14px; }
        .sp-rings {
            width: 74px; height: 74px;
        }
        .sp-ring--1 {
            width: 74px; height: 74px;
        }
        .sp-ring--2 {
            width: 54px; height: 54px;
        }
        .sp-ring--3 {
            width: 36px; height: 36px;
        }
        .sp-logo-wrap {
            width: 28px; height: 28px;
        }
        .sp-progress { width: 92px; }
        .sp-loading-label { font-size: 9.5px; }
    }
    `}</style>
);

export default StreamPlayerEmptyState;
