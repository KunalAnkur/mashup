"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { Input } from "@/components/UI";
import { FaVolumeUp } from "react-icons/fa";
import { ImSpinner2 } from "react-icons/im";
import { LuCheck, LuMonitor, LuPlay, LuRefreshCw, LuVolume2, LuVolumeX } from "react-icons/lu";
import { RootState } from "@/lib/store";
import { setRefers, setScreenSharing, updateRoomInfo } from "@/lib/store/slices/roomSlice";
import { useMediaStreamContext } from "@/context/MediaStreamContext";
import { helper } from "@/utils";
import { useScreenShareQualityControl, useScreenShareSupport } from "@/hooks";
import { ScreenShareQualityPicker } from "@/components/UI/ScreenShareQualityPicker";
import {
  ScreenShareChoosing,
  ScreenShareNoSound,
  ScreenShareOnPhone,
  ScreenShareStart,
} from "@/components/ScreenShare/ScreenShareScenes";
import { showError } from "@/utils/toast";
import { useTranslations } from "@/i18n/I18nProvider";
import type { Playlist } from "@/types/storeTypes";
import {
  appScrollbarHideClass,
  dashPageContentWrapClass,
  appStreamScreenAudioOnlyStateClass,
  appStreamScreenActionBarClass,
  appStreamScreenActionBarControlsClass,
  appStreamScreenAudioToggleClass,
  appStreamScreenAudioToggleKnobClass,
  appStreamScreenAudioToggleTrackClass,
  appStreamScreenCheckClass,
  appStreamScreenPreviewFrameClass,
  appStreamScreenPrimaryButtonClass,
  appStreamScreenQuietButtonClass,
  appStreamScreenSupportCopyClass,
  appStreamScreenTitleClass,
} from "@/components/UI/classTokens";

const ScreenSharePage = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const authState = useSelector((state: RootState) => state.auth);
  const { setStream: setMediaStream, setScreenType } = useMediaStreamContext();
  const canScreenShare = useScreenShareSupport();
  const tToast = useTranslations("toast");
  const tStream = useTranslations("stream");
  const tCommon = useTranslations("common");

  // State management
  const [stream, setStream] = useState<MediaStream | null>(null);
  const qualityControl = useScreenShareQualityControl(stream);
  const screenShareQuality = qualityControl.quality;
  const [audioOnly, setAudioOnly] = useState(false);
  /** The browser's own "choose what to share" window is open. */
  const [isChoosing, setIsChoosing] = useState(false);
  /** The person said they are fine with sharing without sound. */
  const [soundSkipped, setSoundSkipped] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Set right before handing the stream off to the room flow (handleStartStreaming), so the
  // unmount cleanup below knows not to stop it. Navigating away any other way (sidebar nav,
  // browser back) should still stop the tracks — there's no dedicated back button anymore.
  const keepStreamAliveRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    streamRef.current = stream;
  }, [stream]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (!keepStreamAliveRef.current) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Handle video element to show preview
  useEffect(() => {
    if (videoRef.current && stream) {
      // Always set the stream to the video element
      // AudioVisualizer will tap into it for audio-only mode
      videoRef.current.srcObject = stream;
    }
    return () => {
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [stream]);

  useEffect(() => {
    if (!stream) return;

    // Sound only: the capture always comes with a picture, so take it out here.
    if (audioOnly) {
      stream.getVideoTracks().forEach((track) => {
        track.stop();
        stream.removeTrack(track);
      });
    }

    // The person pressed the browser's own "Stop sharing".
    const handleTrackEnded = () => {
      setStream(null);
      setMediaStream(null);
      setScreenType(null);
    };
    const tracks = stream.getTracks();
    tracks.forEach((track) => track.addEventListener("ended", handleTrackEnded));
    return () => tracks.forEach((track) => track.removeEventListener("ended", handleTrackEnded));
  }, [stream, audioOnly, setMediaStream, setScreenType]);

  /** Opens the browser's window, with our picture hints under it while it is up. */
  const capture = useCallback(async () => {
    setIsChoosing(true);
    try {
      const captured = await helper.captureTabStream({
        preferredDisplaySurface: "tab",
        quality: screenShareQuality,
      });
      if (!mountedRef.current) {
        // They left the page while the browser was still asking: do not keep recording.
        captured.mediaStream?.getTracks().forEach((track) => track.stop());
        return { mediaStream: null, screenType: null };
      }
      return captured;
    } finally {
      setIsChoosing(false);
    }
  }, [screenShareQuality]);

  const handleShareScreen = useCallback(async () => {
    // The page renders its unsupported state instead of this flow on mobile, so reaching here
    // means the check changed under us (or the button was triggered some other way).
    if (!canScreenShare) {
      showError(tStream("screenShareUnsupportedTitle"), tStream("screenShareUnsupportedDescription"));
      return;
    }
    try {
      const { mediaStream, screenType } = await capture();

      if (!mediaStream) {
        // User cancelled or capture failed: whatever was shared before stays.
        return;
      }
      stream?.getTracks().forEach((track) => track.stop());
      setSoundSkipped(false);
      setMediaStream(mediaStream);
      setScreenType(screenType);
      setStream(mediaStream);
      const screenItem: Playlist = {
        id: mediaStream.id,
        type: "stream",
        source: "screen",
        link: tStream("screenShare"),
        selected: true, 
        onlyAudio: audioOnly,
        metadata: {
          title: tStream("screenShare"),
          description: screenType ? `${screenType}-${tStream("liveScreenSharingSession")}` : tStream("liveScreenSharingSession"),
          thumbnail: undefined,
          author: authState.user?.name || authState.user?.username || tCommon("you"),
        },
      };
      dispatch(setScreenSharing(screenItem));
      // Store in MediaStreamContext for use in room (MediaStream cannot be in Redux)
      
    } catch (err: unknown) {
      const errorName = err instanceof Error ? err.name : undefined;
      // Only show alert for unexpected errors, not user cancellations
      if (errorName === 'NotAllowedError' || errorName === 'AbortError') {
        // User cancelled or permission denied - silently handle
        console.log("Screen sharing cancelled or permission denied");
        return;
      }
      
      // For other errors, log but don't show alert (less intrusive)
      console.error("Screen sharing error:", err);
      // Only show toast for truly unexpected errors
      if (errorName !== 'NotFoundError' && errorName !== 'NotReadableError') {
        showError(tToast("screenSharingFailed"), tToast("checkPermissions"));
      }
    }
  }, [audioOnly, authState.user, canScreenShare, capture, dispatch, setMediaStream, setScreenType, stream, tCommon, tStream, tToast]);

  /**
   * Flipping audio-only is not a state change — it is a re-capture.
   *
   * Turning it ON can drop the video track from the stream we already have. Turning it
   * OFF cannot: a stream captured without video cannot grow one, so the browser has to be
   * asked again, and the old stream is kept alive until the new one is actually in hand.
   * Cancelling that second prompt leaves everything exactly as it was.
   *
   * Lifted out of the JSX when the controls moved into the action bar — sixty lines of
   * capture logic inline in an onChange made the bar's markup unreadable.
   */
  const handleAudioOnlyToggle = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newAudioOnly = e.target.checked;
    
    if (stream) {
      if (newAudioOnly) {
        // Enable audio-only: remove video tracks
        setAudioOnly(true);
        const videoTracks = stream.getVideoTracks();
        const audioTracks = stream.getAudioTracks();
        if (videoTracks.length > 0) {
          const audioOnlyStream = new MediaStream(audioTracks);
          videoTracks.forEach(track => {
            track.stop();
            stream.removeTrack(track);
          });
          setStream(audioOnlyStream);
          setMediaStream(audioOnlyStream);
        } else {
          setMediaStream(stream);
        }
      } else {
        // Disable audio-only: need to re-capture with video
        // Keep the current stream active while re-capturing
        try {
          const {mediaStream: newStream, screenType: newScreenType} = await capture();
          
          if (newStream) {
            // Successfully captured new stream with video
            // Stop old stream tracks
            const oldStream = stream;
            oldStream.getTracks().forEach(track => track.stop());
            
            // Set new stream
            setStream(newStream);
            setMediaStream(newStream);
            setScreenType(newScreenType);
            setAudioOnly(false);
            setSoundSkipped(false);
          } else {
            // User cancelled - keep current stream and audio-only mode
            console.log("Re-capture cancelled, keeping audio-only mode");
            // audioOnly state stays true, stream stays active
          }
        } catch (error: unknown) {
          const errorName = error instanceof Error ? error.name : undefined;
          console.error("Error re-capturing stream with video:", error);
          // If re-capture fails, keep current stream active
          // Don't stop the stream or change state
          if (errorName === 'NotAllowedError' || errorName === 'AbortError') {
            // User cancelled or permission denied - silently keep current state
            console.log("Re-capture cancelled or denied, keeping audio-only mode");
          } else {
            // Other errors - show message but keep stream active
            showError(tToast("failedToReenableVideo"), tToast("audioOnlyActive"));
          }
          // Keep audioOnly as true, stream stays active
        }
      }
    } else {
      // No stream yet, just update state
      setAudioOnly(newAudioOnly);
    }
    },
    [capture, setMediaStream, setScreenType, stream, tToast]
  );

  const handleStartStreaming = useCallback(async () => {
    if (!stream) return;
    keepStreamAliveRef.current = true;

    try {
      // Build a playlist entry for screen sharing
      const screenItem: Playlist = {
        id: stream.id,
        type: "stream",
        source: "screen",
        link: tStream("screenShare"),
        selected: true,
        onlyAudio: audioOnly,
        metadata: {
          title: tStream("screenShare"),
          description: tStream("liveScreenSharingSession"),
          thumbnail: undefined,
          author: authState.user?.name || authState.user?.username || tStream("you"),
        },
      };
      
      // * Calling this for cleaning up the playlist so that only sceen sharing object
      dispatch(updateRoomInfo({ playlist: [] }));
      // Save playlist and mark refer so AuthGuard can create the room
      dispatch(setScreenSharing(screenItem));
      dispatch(
        setRefers({
          refer: true,
        })
      );

      // If not authenticated, go to login; AuthGuard will create room after login
      if (!authState.isAuthenticated) {
        router.push(`/login?redirect=${encodeURIComponent(`/stream/screen`)}`);
        return;
      }

      // If authenticated, AuthGuard (on /stream/screen) will see refer+playlist and create room
      setIsCreatingRoom(true);
    } catch (error) {
      console.error("Error creating room:", error);
      showError(tToast("failedToCreateRoom"), tToast("checkConnection"));
      setIsCreatingRoom(false);
    }
  }, [stream, audioOnly, dispatch, router, authState.isAuthenticated, authState.user, tStream, tToast]);

  useEffect(() => {
    const handleGlobalWheel = (event: WheelEvent) => {
      const scrollContainer = contentScrollRef.current;
      if (!scrollContainer || event.deltaY === 0) return;

      const target = event.target as Node | null;
      if (target && scrollContainer.contains(target)) {
        return;
      }

      const canScroll = scrollContainer.scrollHeight > scrollContainer.clientHeight;
      if (!canScroll) return;

      event.preventDefault();
      scrollContainer.scrollTop += event.deltaY * 1.35;
    };

    window.addEventListener("wheel", handleGlobalWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleGlobalWheel);
    };
  }, []);


  /**
   * Nothing on this page works without getDisplayMedia, and the links into it are already
   * hidden where it is missing — but the URL is shareable, so the page still has to answer
   * for itself rather than showing a share button that can only fail.
   */
  if (canScreenShare === null) {
    return null;
  }

  const wrapClass = `${dashPageContentWrapClass} ${appScrollbarHideClass}`;

  if (!canScreenShare) {
    return (
      <div className={wrapClass}>
        <ScreenShareOnPhone />
      </div>
    );
  }

  const tabSoundSupported = helper.canShareTabSound();
  const hasSound = !!stream && stream.getAudioTracks().length > 0;
  const askAboutSound = !!stream && !hasSound && !soundSkipped;

  return (
    <div ref={contentScrollRef} className={wrapClass}>
      {isChoosing && <ScreenShareChoosing withSound={tabSoundSupported} />}

      {!stream ? (
        <div className="mx-auto flex min-h-full w-full flex-col items-center justify-center py-2 lg:px-4">
          <ScreenShareStart onShare={handleShareScreen} busy={isChoosing} withSound={tabSoundSupported} />
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 lg:px-4">
          <h1 className={appStreamScreenTitleClass}>
            {askAboutSound
              ? tStream("almostReady")
              : audioOnly
                ? tStream("readyTitleSound")
                : tStream("readyTitle")}
          </h1>

          {/* Shorter than 16:9 on a low window, so the bar below stays in view. */}
          <div className={`${appStreamScreenPreviewFrameClass} relative aspect-video max-h-[calc(100dvh-200px)] min-h-[320px] w-full animate-fade-in`}>
            <video
              ref={videoRef}
              autoPlay
              muted={true}
              playsInline
              className={audioOnly ? "hidden" : "h-full w-full object-contain"}
            />
            {audioOnly && (
              <div className={`absolute inset-0 flex flex-col items-center justify-center gap-2 text-center ${appStreamScreenAudioOnlyStateClass}`}>
                <FaVolumeUp className="text-5xl text-pink-400" />
                <div className="text-lg font-semibold text-dashText">{tStream("audioOnlyMode")}</div>
                <div className={appStreamScreenSupportCopyClass}>{tStream("streamingAudioFromTab")}</div>
              </div>
            )}
            {askAboutSound ? (
              <ScreenShareNoSound
                onPickAgain={handleShareScreen}
                onSkip={audioOnly ? undefined : () => setSoundSkipped(true)}
                withSound={tabSoundSupported}
              />
            ) : (
              <div className="absolute start-3 top-3 flex gap-2 sm:start-5 sm:top-5">
                {!audioOnly && (
                  <span className={appStreamScreenCheckClass}>
                    <LuCheck className="text-green-300" strokeWidth={3} />
                    <LuMonitor />
                    {tStream("checkPicture")}
                  </span>
                )}
                <span className={appStreamScreenCheckClass}>
                  {hasSound && <LuCheck className="text-green-300" strokeWidth={3} />}
                  {hasSound ? <LuVolume2 /> : <LuVolumeX />}
                  {hasSound ? tStream("checkSound") : tStream("checkNoSound")}
                </span>
              </div>
            )}
          </div>

          {/* Everything you do next, pinned to the foot of the scroll area — see
              appStreamScreenActionBarClass for why. */}
          <div className={appStreamScreenActionBarClass}>
            <div className={appStreamScreenActionBarControlsClass}>
              <button
                type="button"
                onClick={handleShareScreen}
                disabled={isChoosing || isCreatingRoom}
                className={appStreamScreenQuietButtonClass}
              >
                <LuRefreshCw className="text-base" />
                {tStream("pickAnother")}
              </button>

              {/* No sound means sound only would share nothing at all. */}
              {(hasSound || audioOnly) && (
                <label className={appStreamScreenAudioToggleClass}>
                  <span className="text-xs font-medium text-dashText sm:text-sm">{tStream("audioOnly")}</span>
                  <Input
                    variant="raw"
                    type="checkbox"
                    checked={audioOnly}
                    onChange={handleAudioOnlyToggle}
                    className="peer sr-only"
                  />
                  <div
                    className={`${appStreamScreenAudioToggleTrackClass} ${audioOnly ? "bg-pink-600" : "bg-white/20"} peer-focus-visible:ring-2 peer-focus-visible:ring-white`}
                  >
                    <div
                      className={`${appStreamScreenAudioToggleKnobClass} ${
                        audioOnly ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </div>
                </label>
              )}

              {/* Hidden in audio-only mode, where there is no video track to
                  constrain. compact drops the written label: the bar is a row of
                  controls, and the monitor icon already says which one this is. */}
              {!audioOnly && <ScreenShareQualityPicker control={qualityControl} compact />}
            </div>

            <button
              type="button"
              onClick={handleStartStreaming}
              disabled={isCreatingRoom || isChoosing || askAboutSound}
              className={`${appStreamScreenPrimaryButtonClass} shrink-0`}
            >
              {isCreatingRoom ? <ImSpinner2 className="animate-spin text-base" /> : <LuPlay className="text-base" />}
              {isCreatingRoom ? tStream("creatingRoom") : tStream("startWatching")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScreenSharePage;
