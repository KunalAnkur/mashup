"use client";
import { PlayerWrapper } from "@/components";
import { flushSync } from "react-dom";
import { useSelector } from "react-redux";
import { useRef, useEffect, useState } from "react";
import { RootState } from "@/lib/store";
import { Panel } from "@/components/Panel";
import type { PhoneTalkPlace } from "@/components/Panel/PanelCallSection";
import ReactionsContainer from "@/components/Panel/ReactionsContainer";
import { useRoomContext } from "@/context/RoomContext";
import { useDispatch } from "react-redux";
import { updateRoomInfo, setUpgradeSubscriptionModal, setContentModal } from "@/lib/store/slices/roomSlice";
import { useMediaStreamContext } from "@/context/MediaStreamContext";
import { useFileContext } from "@/context/FileContext";
// AFFILIATE GIFT (disabled) — the product sheet. Its only opener was the "see more"
// toggle inside ProductCarousel (the empty-state shelf), so with that gone nothing can
// set room.settings.bottomSheet and this could never be shown.
// import ProductBottomSheet from "@/components/Product/ProductBottomSheet";
import UpgradeSubscriptionModal from "@/components/Modals/UpgradeSubscriptionModal";
import PlaybackBlockedModal from "@/components/Modals/PlaybackBlockedModal";
import { isMobile } from "react-device-detect";
import { RoomContentModal } from "@/components/Room/RoomContentModal";
import FilmUndoNote from "@/components/Room/FilmUndoNote";
import HostInvitePrompt from "@/components/Room/HostInvitePrompt";
import RoomBackdrop from "@/components/Room/RoomBackdrop";
import RoomMotion from "@/components/Room/RoomMotion";
import RoomStopScreen from "@/components/Room/RoomStopScreen";
import RoomTopBar from "@/components/Room/RoomTopBar";
import { isDesktopRoom, useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import { useSidewaysPhone, useSpaceOverKeyboard } from "@/components/Room/usePhoneScreen";
import RoomCameras from "@/components/VideoCall/RoomCameras";
import { useCallTiles } from "@/components/VideoCall/useCallTiles";
import { useRoomMinutes } from "@/hooks/useRoomMinutes";
import { usePlaylistActions } from "@/hooks/usePlaylistActions";
import { setPanelCollapsed } from "@/lib/store/slices/roomSlice";
import { useTranslations } from "@/i18n/I18nProvider";
import {
  appFixedViewportPageClass,
  phonePanelBarClass,
  phoneSidePanelClass,
  roomBodyClass,
  roomBodyFrameClass,
  roomBodyFramePadClass,
  roomBodyLayoutClass,
  roomColumnClass,
  roomFilmCardClass,
  roomFrameClass,
  roomPanelCardClass,
  roomPanelHeightClass,
  roomPanelUnderFacesClass,
  roomPanelSheetClass,
  roomPanelSheetGripClass,
  roomPanelSheetHandleClass,
  roomStageClass,
  type RoomCameraLayout,
} from "@/components/UI/classTokens";
import ActivityRoomSurface from "@/components/Activity/ActivityRoomSurface";
import ReconnectingBanner from "@/components/Party/ReconnectingBanner";
const Page = () => {
  const dispatch = useDispatch();
  const roomState = useSelector((state: RootState) => state.room);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Where RoomTopBar keeps the place for the game's own "Exit game" button.
  const [exitSlot, setExitSlot] = useState<HTMLElement | null>(null);
  const { isJoined, isHost, connectionFailed, joinRefused, participants } = useRoomContext();
  const desktop = useIsDesktopRoom();
  // Nothing can play: the connection is gone for good, or the room was full.
  const stopped = connectionFailed || joinRefused;

  // Warn before tab close while user is in room
  useEffect(() => {
    if (!isJoined) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // Modern browsers ignore custom messages and show their own generic warning
      // But we still need to set returnValue or return a string to trigger the dialog
      e.preventDefault();
      e.returnValue = ''; // Required for Chrome
      return ''; // Required for some other browsers
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isJoined]);

  // * This code block is for cleaning up the orphaned screen share data from the playlist
  const { stream } = useMediaStreamContext();
  useEffect(() => {
    if (!stream && isHost) {
      const playlist = roomState.playlist;
      const hasScreenShare = playlist.some((item) => item.source === "screen");
      if (hasScreenShare) {
        console.log("Host has no stream - showing modal to prompt screen share");
        const newPlaylist = playlist
          .filter((item) => item.source !== "screen")
          .map((item, index) => ({ ...item, selected: index === 0 }));
        dispatch(updateRoomInfo({ playlist: newPlaylist }));
        // * We will not going to update in the database so we can keep those data in case we require to debugg it
        // updateRoomByRoomId({ roomId: roomState.roomId!, body: { playlist: newPlaylist } }).unwrap();  
      }
    }
  }, [stream, isHost, roomState.playlist, dispatch, roomState.roomId]);

  /**
   * * The below code block is responsible for cleaning i.e when there is a playlist in the database for local file streaming
   * * existed but it is not saved at all in the local storage access. So in that case because there is no reference of the actual files 
   * * which are stored then we gonna remove those all unneccessary files present in the playlist tabs
   * 
   * !The above assumption was wrong because while creating the room for screenshare the old file data was already stored in 
   * !playlist state so i just need to clean that up before creating a new room for screensharing so anymore below code block
   * !we will going to comment it out
   * 
   * * [Update]: Bringing this bottom code block again because it is usefull during the time When user did not given a permission of file editing
   * * so in that case when user reload on room page. The empty orphaned playlist appears which need to be cleaned
   */
  
  const { files, lockedFiles, isInitialFilesLoaded } = useFileContext()
  useEffect(() => {
    if (!isHost || !isInitialFilesLoaded) return;
    console.log("------- This is file stream checker -----");
    const playlist = roomState.playlist;
    const fileContents = playlist.filter(content => content.source === 'file');
    if (!fileContents.length) return;
    // * This is basically a subset this prove whether all the file content are accessible in local storage or not.
    // const isAllPlaylistFileSaved = fileContents.every(content => files.some(file => file.id === content.id));
    // Locked films stay in the playlist: the player offers to open them again (FileReopenCard).
    const savedFileIds = new Set([...files, ...lockedFiles].map((file) => file.id));
    const isAllPlaylistFileSaved = fileContents.every((content) => savedFileIds.has(content.id));
    console.log('FileContext ===== Files & FilesContents ======', { files, fileContents, isAllPlaylistFileSaved })
    if (!isAllPlaylistFileSaved) {
      const existedFileContents = playlist.filter(content => (content.source === 'file' && savedFileIds.has(content.id)));
      const restContents = playlist.filter(content => content.source !== 'file');
      const newPlaylist = [...restContents, ...existedFileContents].map((content) => ({
          ...content,
          // selected: index === 0
      }));
      dispatch(updateRoomInfo({ playlist: newPlaylist }));
    }

  }, [files, lockedFiles, isHost, isInitialFilesLoaded, roomState.playlist, dispatch])

  /**
   * Activity rooms put a game where the player goes. Everything else about the room —
   * the panel, the layout, chat, invites, participant limits — is unchanged, which is
   * why this is one flag rather than a second kind of room.
   */
  const isActivityRoom = roomState.playlist.some((item) => item.type === "activity");
  const { isPlaybackBlocked } = useRoomMinutes();

  // `playerActive` is only ever set by the stream player's empty state, which never
  // mounts here — so an activity room would inherit whatever the last media room left
  // behind. A game always fills its surface, so treat it as active.
  const surfaceIsActive = !stopped && (isActivityRoom || roomState.settings.playerActive);

  const tRoom = useTranslations("room");
  const panelCollapsed = roomState.settings.panelCollapsed;
  const { addPlaylistContent } = usePlaylistActions();
  const contentModalOpen = roomState.settings.contentModal;

  /**
   * A game room on a phone starts with the panel down, and leaving puts it back.
   *
   * Sharing the column, the board got roughly a quarter of the screen — the panel is a
   * chat log and takes what it is given. Collapsing on arrival hands the game the whole
   * viewport, and the bar under the board brings the panel back over it.
   *
   * The collapse is borrowed, not imposed: whatever the panel was before the game is
   * remembered and restored on the way out. Without that, exiting dropped you into a
   * video room with no panel and no obvious way back to it — the control that restores it
   * elsewhere lives in the player's overlay, which the empty state does not mount.
   *
   * Runs once per entry rather than on every render of one, so reopening the panel mid-game
   * and then rotating the phone does not shut it again. A narrow window on a computer gets
   * the same sheet as a phone, so it counts too, until it is made wide again.
   */
  const panelBeforeGameRef = useRef<boolean | null>(null);
  // Read through a ref so capturing the pre-game value does not make this effect depend on
  // it — depending on it would re-run the effect the moment it collapses the panel.
  const panelCollapsedRef = useRef(panelCollapsed);
  panelCollapsedRef.current = panelCollapsed;

  useEffect(() => {
    if (isActivityRoom && (isMobile || !isDesktopRoom())) {
      if (panelBeforeGameRef.current !== null) return;

      panelBeforeGameRef.current = panelCollapsedRef.current;
      dispatch(setPanelCollapsed({ panelCollapsed: true }));
      return;
    }

    // Out of the game, or wide now — only our own collapse is undone. A null ref means we
    // never touched it (desktop, or the room was never a game), so nothing is restored.
    const before = panelBeforeGameRef.current;
    if (before === null) return;

    panelBeforeGameRef.current = null;
    dispatch(setPanelCollapsed({ panelCollapsed: before }));
  }, [isActivityRoom, desktop, dispatch]);

  // Sideways a phone has no height for a chat next to a film: it goes away, and comes back upright.
  const sideways = useSidewaysPhone();
  const panelBeforeSidewaysRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (sideways) {
      panelBeforeSidewaysRef.current = panelCollapsedRef.current;
      dispatch(setPanelCollapsed({ panelCollapsed: true }));
    } else if (panelBeforeSidewaysRef.current !== null) {
      dispatch(setPanelCollapsed({ panelCollapsed: panelBeforeSidewaysRef.current }));
      panelBeforeSidewaysRef.current = null;
    }
  }, [sideways, dispatch]);

  // The panel's state outlives the room: without this, the next film opened with its chat hidden.
  useEffect(
    () => () => {
      const borrowed = [panelBeforeGameRef.current, panelBeforeSidewaysRef.current];
      panelBeforeGameRef.current = null;
      panelBeforeSidewaysRef.current = null;
      if (borrowed.includes(false)) dispatch(setPanelCollapsed({ panelCollapsed: false }));
    },
    [dispatch]
  );

  const mobilePanelHeightClass = roomState.settings.bottomSheet
    ? "h-[40vh]"
    : surfaceIsActive
      ? "h-[75vh]"
      : "h-[60vh]";

  // While real video is playing, size the mobile player box to the video's 16:9 shape
  // instead of a fixed 40vh — that fixed box letterboxed the picture with black bars above
  // and below. The freed height goes to the panel below it. Not for games (they fill their
  // own surface) or the empty state (it needs the taller box for its content + shelf).
  const filmIsOn = roomState.settings.playerActive && !isActivityRoom && !stopped;

  /**
   * Faces on a computer. Swap (faces big, film small) changes only this person's own screen; it
   * needs a film to make small, and ends by itself when the last camera goes off or everyone else left.
   */
  const { anyCamera, others, iAmOn } = useCallTiles();
  const [swapped, setSwapped] = useState(false);
  useEffect(() => {
    if (!anyCamera || participants.length < 2) setSwapped(false);
  }, [anyCamera, participants.length]);
  const bigFaces = swapped && anyCamera && filmIsOn && desktop;
  // My own only while my mic or camera is on.
  const faces = others.length + (iAmOn ? 1 : 0);
  const cameraLayout: RoomCameraLayout =
    !anyCamera || !desktop ? "off" : panelCollapsed ? (bigFaces ? "swapSide" : filmIsOn ? "sideFilm" : "side") : bigFaces ? "swap" : faces <= 2 ? "stack" : "row";
  const facesOverPanel = faces === 1 ? 1 : 2;

  /**
   * A phone's panel never goes away completely while there is something to keep: under a game it is the
   * bar with mic, camera and chat, and under a film it is only the faces and the two buttons.
   */
  const phonePlace: PhoneTalkPlace =
    desktop || !panelCollapsed ? "panel" : isActivityRoom ? "game" : iAmOn || others.length > 0 ? "film" : "panel";
  const phoneBar = phonePlace !== "panel";
  // Full rooms have no chat to show yet.
  const phoneAlone = !desktop && joinRefused;
  const space = useSpaceOverKeyboard(containerRef);

  /** Straight into the message box (or the emojis) from the bar under a game. */
  const openChat = (start: "text" | "gif" | "emoji") => {
    // Now, not on the next frame: iPhones open the keyboard only from inside the tap.
    flushSync(() => dispatch(setPanelCollapsed({ panelCollapsed: false })));
    const panel = panelRef.current;
    if (start === "text") panel?.querySelector<HTMLElement>("[data-chat-input]")?.focus();
    else panel?.querySelector<HTMLElement>(`[data-${start}-button]`)?.click();
  };

  // On a computer the closed panel stays until it has slid out (RoomMotion).
  const [panelGone, setPanelGone] = useState(panelCollapsed);
  useEffect(() => {
    if (!panelCollapsed) setPanelGone(false);
  }, [panelCollapsed]);
  const panelLeaving = panelCollapsed && desktop && !panelGone;

  const handleCloseUpgradeModal = () => {
    dispatch(setUpgradeSubscriptionModal({ open: false }));
  };

  return (
    <>
      {/* Upgrade Subscription Modal */}
      <UpgradeSubscriptionModal
        isOpen={roomState.settings.upgradeSubscriptionModal}
        onClose={handleCloseUpgradeModal}
        // A per-session watch cap is a watch-time problem, so it gets the watch-limit copy and
        // the plan that removes it; analytics still records it under its own name.
        context={
          roomState.settings.upgradeSubscriptionContext === "games"
            ? "games"
            : roomState.settings.upgradeSubscriptionContext === "watch_time_session"
              ? "watch_limit"
              : "room_full"
        }
        analyticsContext={roomState.settings.upgradeSubscriptionContext ?? "room_full"}
      />

      {/* Daily watch-limit block — non-dismissable, unlike the modal above */}
      <PlaybackBlockedModal
        isOpen={isPlaybackBlocked}
        variant={isActivityRoom ? "play" : "watch"}
      />

      <HostInvitePrompt />

      <RoomContentModal
        open={contentModalOpen}
        onClose={() => dispatch(setContentModal({ open: false }))}
        onAddContent={addPlaylistContent}
      />

      <div ref={containerRef} className={`${appFixedViewportPageClass} relative h-[100dvh] overflow-hidden flex flex-col max-room:landscape:flex-row room:flex-row ${roomFrameClass}`}
        // While someone types on a phone: exactly the space over the keyboard.
        style={space ? { position: "fixed", insetInline: 0, top: space.top, height: space.height, minHeight: 0 } : undefined}
      >
        <RoomBackdrop stageRef={stageRef} active={surfaceIsActive} />
        <RoomMotion
          rootRef={containerRef}
          layout={cameraLayout === "off" ? "off" : `${cameraLayout}${faces}`}
          panelOpen={!panelCollapsed}
          enabled={desktop}
          onPanelGone={() => setPanelGone(true)}
        />
        <div
          className={`
            relative z-10 w-full bg-transparent max-room:transition-all max-room:duration-300 ${roomColumnClass}
            ${panelCollapsed
              ? "min-h-0 min-w-0 flex-1 h-full"
              : isActivityRoom
                // The panel is a sheet over this on a phone, so the game keeps the whole
                // viewport whether it is up or down. Above md it is a side column and the
                // surface shares the row as usual.
                ? "min-h-0 min-w-0 flex-1 h-full room:h-full"
                : filmIsOn
                  ? "max-room:aspect-video max-room:shrink-0 max-room:landscape:aspect-auto max-room:landscape:h-full max-room:landscape:w-auto max-room:landscape:min-w-0 max-room:landscape:flex-1 room:h-full room:flex-1"
                  : "min-h-0 flex-1 h-[40vh] max-room:landscape:h-full max-room:landscape:min-w-0 room:h-full"
            }
          `}
        >
          <RoomTopBar exitSlotRef={setExitSlot} />
          <div className={`${roomBodyFrameClass} ${cameraLayout === "off" || cameraLayout === "stack" ? "" : roomBodyFramePadClass}`}>
            <div className={`${roomBodyClass} ${roomBodyLayoutClass[cameraLayout]}`}>
              <div ref={stageRef} data-mini={bigFaces} className={`group/film ${roomStageClass}`}>
                {/* Only classes change around the player: moving it in the tree would restart the film. */}
                <div data-motion="film" data-motion-fixed={!filmIsOn} className={`relative h-full w-full ${filmIsOn ? roomFilmCardClass : ""}`}>
                  {stopped ? (
                    <RoomStopScreen />
                  ) : isActivityRoom ? (
                    // The exit control lives inside the surface, not here: leaving has to tell
                    // the activity runtime as well as rewrite the playlist, and the session it
                    // has to speak to only exists in there.
                    <ActivityRoomSurface exitSlot={exitSlot} />
                  ) : (
                    <PlayerWrapper fullscreenTargetRef={containerRef} />
                  )}
                  <FilmUndoNote isHost={isHost} hidden={!filmIsOn || bigFaces} />
                </div>
                {/* Socket recovery status — inside this container so it stays visible in fullscreen */}
                <ReconnectingBanner />
              </div>
              {desktop && <RoomCameras layout={cameraLayout} canSwap={filmIsOn} onSwap={() => setSwapped(!bigFaces)} />}
            </div>
          </div>
          {/* Flying Emoji Animations - Inside fullscreen container to work in fullscreen mode */}
          <ReactionsContainer />
          {/* AFFILIATE GIFT (disabled) */}
          {/* <ProductBottomSheet /> */}
        </div>
        <div
          ref={panelRef}
          data-motion="panel"
          inert={panelLeaving}
          className={`
            z-10 overflow-hidden bg-transparent max-room:transition-all max-room:duration-300 max-room:ease-in-out
            ${phoneAlone || (panelCollapsed && !panelLeaving && !phoneBar)
              ? "hidden"
              : phonePlace !== "panel"
              ? phonePanelBarClass[phonePlace]
              : `flex flex-col ${roomPanelCardClass} ${
                  isActivityRoom
                    ? roomPanelSheetClass
                    : filmIsOn
                      ? `max-room:min-h-0 max-room:flex-1 ${phoneSidePanelClass}`
                      : `${mobilePanelHeightClass} ${phoneSidePanelClass}`
                } ${cameraLayout === "stack" ? roomPanelUnderFacesClass[facesOverPanel] : roomPanelHeightClass} room:w-[var(--room-panel)] room:shrink-0 w-full z-40 room:z-auto shadow-2xl room:shadow-none room:relative`
            }
          `}
        >
          {isActivityRoom && !phoneBar ? (
            <button
              type="button"
              onClick={() => dispatch(setPanelCollapsed({ panelCollapsed: true }))}
              className={roomPanelSheetHandleClass}
              aria-label={tRoom("closePanel")}
            >
              <span className={roomPanelSheetGripClass} />
            </button>
          ) : null}
          <Panel place={phonePlace} typing={!!space} onOpenChat={openChat} />
        </div>
      </div>
    </>
  );
};

export default Page;
