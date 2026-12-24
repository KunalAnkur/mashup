// app/ClientRoot.tsx
"use client";

// Side effect only, and first: guards the DOM against browser page translation before React
// renders anything. See lib/domTranslationGuard.ts.
import "@/lib/domTranslationGuard";
import { ReactNode, useEffect, useState } from "react";
import { SocketProvider } from "@/context/SocketContext"; // adjust the path
import { store, persistor } from '@/lib/store';
import { Provider, useSelector } from 'react-redux';
import { PersistGate } from "redux-persist/integration/react";
import AuthGuard from "@/context/AuthGuard";
import { FileProvider } from "@/context/FileContext";
import { MediaStreamProvider } from "@/context/MediaStreamContext";
import GoogleAuthProvider from "@/components/GoogleAuth/GoogleOAuthProvider";
import GoogleOneTap from "@/components/GoogleAuth/GoogleOneTap";
import { PostHogProvider } from "@/components/PostHogProvider";
import { Toaster } from 'react-hot-toast';
import { createPortal } from "react-dom";
import LocalePersistence from "@/components/LanguageSelector/LocalePersistence";
import { setFocused } from "@/lib/store/slices/roomSlice";
import WelcomeMarketingModal, { MARKETING_POPUP_SNOOZE_KEY } from "@/components/Modals/WelcomeMarketingModal";
import { RootState } from "@/lib/store";
import OurSpaceTimezoneSync from "@/components/OurSpace/OurSpaceTimezoneSync";
import OurSpaceLanding from "@/components/OurSpace/OurSpaceLanding";

// Mounted inside Provider+PersistGate so it can read Redux state
function MarketingModalTrigger() {
    const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (
            isAuthenticated &&
            user &&
            !user.isGuestUser &&
            user.marketingEmailsOptIn === null
        ) {
            let snoozed = false;
            try { snoozed = sessionStorage.getItem(MARKETING_POPUP_SNOOZE_KEY) === "1"; } catch {}
            if (snoozed) return;
            // Small delay so the page renders before the modal pops
            const t = setTimeout(() => setOpen(true), 800);
            return () => clearTimeout(t);
        }
    }, [isAuthenticated, user]);

    return (
        <WelcomeMarketingModal
            isOpen={open}
            onClose={() => setOpen(false)}
        />
    );
}

/**
 * Messages (errors, "saved") sit in the body, above open windows (z 9999). Inside the page's
 * layer (z 10) no z-index could lift them over a window, so they showed dimmed behind it.
 */
function BodyToaster() {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    if (!mounted) return null;
    return createPortal(
        <Toaster
            position="top-right"
            containerStyle={{ zIndex: 10000 }}
            toastOptions={{
                className: '',
                style: {
                    background: '#1f1f23',
                    color: '#fff',
                    borderRadius: '12px',
                },
            }}
        />,
        document.body
    );
}

export default function ClientRoot({ children }: { children: ReactNode }) {
    useEffect(() => {
        if (window.location.pathname.includes('/room/')) return
        if (store.getState().room.focused) return;

        const markFocused = () => {
            if (!store.getState().room.focused) {
                store.dispatch(setFocused(true));
            }
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("keydown", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
        };

        const handleFirstInteraction = () => {
            markFocused();
        };

        window.addEventListener("click", handleFirstInteraction);
        window.addEventListener("keydown", handleFirstInteraction);
        window.addEventListener("touchstart", handleFirstInteraction, { passive: true });
        return () => {
            window.removeEventListener("click", handleFirstInteraction);
            window.removeEventListener("keydown", handleFirstInteraction);
            window.removeEventListener("touchstart", handleFirstInteraction);
        };
    }, []);

    return (
        <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
                <PostHogProvider>
                    {/* <LocalePersistence /> */}
                    <GoogleAuthProvider>
                        <GoogleOneTap />
                        <AuthGuard>
                            <FileProvider>
                                <MediaStreamProvider>
                                    {/* <SocketProvider> */}
                                    {children}
                                    {/* </SocketProvider> */}
                                </MediaStreamProvider>
                            </FileProvider>
                        </AuthGuard>
                        <MarketingModalTrigger />
                        <OurSpaceTimezoneSync />
                        <OurSpaceLanding />
                    </GoogleAuthProvider>
                    <BodyToaster />
                </PostHogProvider>
            </PersistGate>
        </Provider>
    );
}
