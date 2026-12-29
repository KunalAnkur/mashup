"use client";
import { useSelector, useDispatch } from "react-redux";
import { useRouter, usePathname, useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { store, type RootState } from "@/lib/store";
import { logout, updateProfile } from "@/lib/store/slices/authSlice";
import { setRoom, setLoading as setRoomLoading } from "@/lib/store/slices/roomSlice";
import { setSubscription, clearSubscription } from "@/lib/store/slices/subscriptionSlice";
import { useVerifyTokenMutation } from "@/lib/store/api/authApi";
import { useCreateRoomMutation, useGetRoomByRoomIdMutation } from "@/lib/store/api/roomApi";
import { useLazyGetMySubscriptionQuery } from "@/lib/store/api/userApi";
import RoomPreparingSplash from "@/components/Container/RoomPreparingSplash";
import RoomClosedScreen from "@/components/Room/RoomClosedScreen";
import GuestSignInModal from "@/components/Billing/GuestSignInModal";
import { useTranslations } from "@/i18n/I18nProvider";
import { trackRoomCreated, trackRoomJoined } from "@/lib/analytics";
import { ourSpaceEnabled } from "@/constants/common";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  // const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const [verifyToken] = useVerifyTokenMutation();
  const [createRoomApi] = useCreateRoomMutation();
  const [getRoomByRoomId] = useGetRoomByRoomIdMutation();
  const [getMySubscription] = useLazyGetMySubscriptionQuery();
  const roomState = useSelector((state: RootState) => state.room);
  const authState = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { roomId: roomRoutId } = useParams();
  const searchParams = useSearchParams();
  const tGuest = useTranslations("auth.guestSignIn");
  const [showGuestHostModal, setShowGuestHostModal] = useState(false);
  /** The address of a room that is not there: an old or a wrong link. */
  const [closedRoom, setClosedRoom] = useState<string | null>(null);

  const refreshAuthState = async () => {
    try {
      const response = await verifyToken().unwrap();
      if (!response.success) {
        dispatch(logout());
        dispatch(clearSubscription());
      } else {
        dispatch(setSubscription(response.data.subscription))
        // The picture may have been changed on another device since this one signed in.
        const { profile, avatar_key, google_picture } = response.data;
        if (avatar_key !== undefined) {
          dispatch(updateProfile({ profile: profile || "", avatarKey: avatar_key, googlePhoto: google_picture }));
        }
        // Fetch subscription info after successful token verification
        // try {
        //   const subscriptionResponse = await getMySubscription().unwrap();
        //   if (subscriptionResponse.success && subscriptionResponse.data) {
        //     dispatch(setSubscription(subscriptionResponse.data));
        //   }
        // } catch (error) {
        //   // Subscription fetch failed, but auth is still valid
        //   console.error("Failed to fetch subscription:", error);
        // }
      }
    } catch (error) {
      // Only the server refusing the token signs out. A server that is down, restarting or busy
      // (no answer, 5xx, 429) must not end everyone's session; the next visit checks again.
      const status = (error as { status?: unknown })?.status;
      if (typeof status === "number" && status >= 400 && status < 500 && status !== 429) {
        dispatch(logout());
        dispatch(clearSubscription());
      }
    }
  };

  // const refreshRoomDetails = async () => {
  //     try {
  //         const roomResponse = await getMyRoom().unwrap();
  //         if (roomResponse.success) {
  //             const data = roomResponse.data;
  //             if (Object.keys(data).length) {
  //                 const result = { ...roomResponse, authId }
  //                 // dispatch(setRoom(result));
  //                 return result;
  //             }
  //             else {
  //                 dispatch(exitRoom());
  //                 return null;
  //             }
  //         } else {
  //             dispatch(exitRoom());
  //             return null;
  //         }
  //     } catch (error) {
  //         dispatch(exitRoom());
  //         return null;
  //     }
  // }

  const createRoomWithRefer = async () => {
    try {
      const playlist = roomState.playlist || [];
      if (!playlist.length) return null;

      // Read auth from the store, not the render-time closure. The sign-in modal calls this
      // straight after dispatching the new user, before React has re-rendered — a captured
      // authState would still say "guest" here, bounce them back to the modal, and then stamp
      // the room with the old guest id so they wouldn't even be its host.
      const currentUser = store.getState().auth.user;

      // Hosting needs a real account — the room's daily watch allowance is funded by its host,
      // and a guest could re-mint one by clearing storage (MOVMASH.md §4.3). Guardian enforces
      // this too; catching it here means a sign-in prompt instead of a 403. Joining is untouched.
      if (currentUser?.isGuestUser) {
        setShowGuestHostModal(true);
        dispatch(setRoomLoading(false));
        return null;
      }

      dispatch(setRoomLoading(true));
      const response = await createRoomApi({
        playlist,
      }).unwrap();
      if (response.success) {
        const roomWithAuth = { ...response, authId: currentUser!.id };
        dispatch(setRoom(roomWithAuth));
        
        // Track room creation
        const firstItem = playlist[0];
        if (firstItem && response.data?.room_id) {
          trackRoomCreated(
            response.data.room_id,
            firstItem.type,
            firstItem.source,
            window.location.pathname.startsWith("/play/") ? "play" : "home",
            firstItem.type === "activity" ? firstItem.link : undefined,
          );
        }
        
        return roomWithAuth;
      } else {
        return null;
      }
    } catch {
      return null;
    }
  };

  const fetchRoomDetailsByRoomId = async (roomId: string | null) => {
    if (!roomId || roomId === "null") return;
    const response = await getRoomByRoomId(roomId).unwrap();
    // console.log("fetchRoomDetailsByRoomId", response, roomId);
    if (response.success) {
      // console.log("Room details fetched successfully:", response.data);
      const roomWithAuth = { ...response, authId: authState.user!.id };
      dispatch(setRoom(roomWithAuth));
      
      // Track room joined (as guest if not host)
      const isHost = response.data?.user_id === authState.user!.id;
      trackRoomJoined(roomId!, isHost ? "host" : "guest");
      // if (roomWithAuth.data.user_id === authState.user!.id) {
      //     // User is the host of the room
      //     // dispatch(setRoom(roomWithAuth));
      // } else {
      //     // User is not the host, so they are joining the room
      //     // dispatch(setRoom(roomWithAuth));
      // }
    }
  };

  // Verify token on mount
  useEffect(() => {
    refreshAuthState();
  }, []);

  // Handle routing logic based on pathname
  useEffect(() => {
    const routeLogic = async () => {
      // Wait for auth state to be determined
      if (authState.loading) return;

      // Auth routes
      // const authRoutes = ["/login", "/signup"];
      const authRoutes = ["/login"];
      const isAuthRoute = authRoutes.includes(pathname);
      // `/pricing` is deliberately not here. It is where the landing page's upgrade buttons
      // point, so a visitor who has never signed in must be able to read the plans first;
      // the sign-in prompt belongs on the checkout button, not in front of the price list.
      const requiresAuthentication =
        pathname === "/subscription" || (ourSpaceEnabled && Boolean(pathname?.startsWith("/our-space")));
      const redirectParam = searchParams?.get("redirect");
      const safeRedirect =
        redirectParam && redirectParam.startsWith("/") ? redirectParam : null;

      const hasPlaylist = roomState.playlist && roomState.playlist.length > 0;

      // If authenticated user is on auth pages, check for refer data and redirect accordingly
      if (isAuthRoute && authState.isAuthenticated) {
        if (safeRedirect) {
          router.replace(safeRedirect);
          return;
        }
        // If user has refer data, create room and redirect
        if (roomState.refer && hasPlaylist) {
          const result = await createRoomWithRefer();
          if (result && result.data?.room_id) {
            router.replace(`/room/${result.data.room_id}`);
            return;
          }
        }
        // Otherwise redirect to home
        router.replace("/");
        return;
      }

      if (requiresAuthentication && !authState.isAuthenticated) {
        const queryString =
          typeof window !== "undefined" ? window.location.search : "";
        const redirectPath = `${pathname || "/"}` + queryString;
        router.replace(`/login?redirect=${encodeURIComponent(redirectPath)}`);
        return;
      }

      // Handle home page
      if (pathname === "/") {
        if (authState.isAuthenticated) {
          // Only redirect to existing room if user has refer data (coming from stream/sync)
          // Don't auto-redirect if user intentionally navigated to home
          if (roomState.refer && hasPlaylist) {
            // If user has refer data (from /stream or /sync), create room
            const result = await createRoomWithRefer();
            if (result && result.data?.room_id) {
              router.replace(`/room/${result.data.room_id}`);
              return;
            }
          }
          // Don't auto-redirect to existing room when user navigates to home
          // Let them stay on home page to create a new room or join a room
        }
        // Otherwise, stay on home page (source selection)
      }

      // Every page that can hand off a playlist and expect a room back — create it here
      // if authenticated and `refer` is set.
      //
      // This list is the contract, and forgetting to add to it is a silent failure: the
      // page dispatches, nothing happens, and its button sits in a loading state forever
      // with no error to show. If a new page dispatches `setRefers`, its route belongs
      // here in the same commit.
      const isStreamRoute =
        pathname === "/stream" ||
        pathname === "/stream/files" ||
        (pathname?.startsWith("/stream/") && pathname !== "/stream/files");
      const isRoomHandoffRoute =
        isStreamRoute ||
        pathname === "/sync" ||
        // A prefix, not an exact match: a game may have a setup page of its own under
        // `/games/<id>` that asks for something before the room exists — a cartridge,
        // say — and it hands off a playlist exactly like `/stream` does. Matching only
        // `/games` meant the first such page dispatched into silence, which is the
        // failure this comment already warned about.
        Boolean(pathname?.startsWith("/games")) ||
        pathname === "/youtube" ||
        // A game somebody tried alone: "Invite your partner" (components/Play/PlayAlone.tsx).
        Boolean(pathname?.startsWith("/play/")) ||
        // Our space: "Watch now" on a watchlist title.
        pathname === "/our-space";

      if (isRoomHandoffRoute && authState.isAuthenticated) {
        if (roomState.refer && hasPlaylist) {
          const result = await createRoomWithRefer();
          if (result && result.data?.room_id) {
            router.replace(`/room/${result.data.room_id}`);
            return;
          }
        }
      }
    };

    routeLogic();
  }, [
    pathname,
    authState.isAuthenticated,
    authState.loading,
    searchParams,
    roomState.haveRoom,
    roomState.roomId,
    roomState.refer,
    roomState.playlist,
  ]);

  // Handle room page

  useEffect(() => {
    // let timeoutId: NodeJS.Timeout | null = null;

    const routeLogic = async () => {
      if (pathname?.startsWith("/room/") && roomRoutId) {
        if (authState.isAuthenticated) {
          // Check if we already have the correct room data loaded
          const hasCorrectRoom = roomState.haveRoom && roomState.roomId === roomRoutId;

          if (!hasCorrectRoom) {
            dispatch(setRoomLoading(true));
            try {
              await fetchRoomDetailsByRoomId(roomRoutId as string);
              // Wait for Redux state to update and DOM to render
              await new Promise((resolve) => setTimeout(resolve, 250));
            } catch (error) {
              // 404: closed or never there. 422: not even shaped like a room. Anything else (server
              // busy, no internet) says nothing about the room, so it does not claim it is closed.
              const status = (error as { status?: unknown })?.status;
              if (status === 404 || status === 422) setClosedRoom(roomRoutId as string);
              else router.replace("/");
              dispatch(setRoomLoading(false));
              return;
            }
          }

          // Use a timeout to ensure smooth transition after room is loaded
          // Check again if room is loaded before hiding skeleton
          if (roomState.haveRoom && roomState.roomId === roomRoutId) {
            dispatch(setRoomLoading(false));
          }
          // timeoutId = setTimeout(() => {

          // }, 150);
        } else {
          // Redirect to login if not authenticated, preserving intended destination
          const queryString =
            typeof window !== "undefined" ? window.location.search : "";
          const redirectPath = `${pathname || "/"}` + queryString;
          router.replace(`/login?redirect=${encodeURIComponent(redirectPath)}`);
          dispatch(setRoomLoading(false));
        }
      } else {
        dispatch(setRoomLoading(false));
      }
    };

    // Only run if auth is not loading
    if (!authState.loading) {
      routeLogic();
    }

    // Cleanup timeout on unmount or dependency change
    return () => {
      // if (timeoutId) {
      //     clearTimeout(timeoutId);
      // }
    };
  }, [
    pathname,
    roomRoutId,
    authState.isAuthenticated,
    authState.loading,
    roomState.haveRoom,
    roomState.roomId,
  ]);

  // Don't show skeleton on public pages
  const publicRoutes = ["/", "/login", "/signup", "/stream", "/stream/files", "/sync"];
  const isStreamSourceRoute = pathname?.startsWith("/stream/") && pathname !== "/stream/files";
  const isPublicRoute = pathname && (publicRoutes.includes(pathname) || isStreamSourceRoute);
  const isRoomRoute = pathname?.startsWith("/room/");

  // Show skeleton if:
  // 1. We're on a room route
  // 2. And either: loading states are true, skeleton state is true, or room data is not ready
  const shouldShowSkeleton =
    isRoomRoute &&
    !isPublicRoute &&
    (authState.loading ||
      roomState.loading ||
      (!roomState.haveRoom || (roomRoutId && roomState.roomId !== roomRoutId)));

  return (
    <>
      <GuestSignInModal
        open={showGuestHostModal}
        onClose={() => setShowGuestHostModal(false)}
        title={tGuest("hostTitle")}
        description={tGuest("hostDescription")}
        onAuthenticated={async () => {
          // Retry the creation that was blocked, now that they have a real account.
          const result = await createRoomWithRefer();
          if (result?.data?.room_id) {
            router.replace(`/room/${result.data.room_id}`);
          }
        }}
      />

      {isRoomRoute && closedRoom && closedRoom === roomRoutId ? (
        <RoomClosedScreen />
      ) : shouldShowSkeleton ? (
        <div className="animate-fade-in">
          <RoomPreparingSplash />
        </div>
      ) : (
        <div className="animate-fade-in">{children}</div>
      )}
    </>
  );
}
