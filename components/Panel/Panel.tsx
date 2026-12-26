"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs } from "@/types/roomTypes";
import ChatTab from "./ChatTab";
import PeopleTab from "./PeopleTab";
import SettingTab from "./SettingTab";
import PlaylistTab from "./PlaylistTab";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";
import { AvatarDropdown } from "../UI";
import Image from "next/image";
import * as constants from "../../constants";
// Added icons for tabs and new feedback icon
import {
  LuCheck,
  LuCrown,
  LuLink,
  LuLogOut,
  LuMessageCircle,
  LuUsers,
  LuSettings,
  LuListVideo,
} from "react-icons/lu";
import { useRoomContext } from "@/context/RoomContext";
import { useLocale, useTranslations } from "@/i18n/I18nProvider";
import { isRtlLocale } from "@/i18n/config";
import { motion } from "framer-motion";
import PanelHeaderActionButton from "./PanelHeaderActionButton";
import useEmblaCarousel from "embla-carousel-react";
import { movmashThemeGradientClass } from "../UI/classTokens";
import PanelCallSection, { type PhoneTalkPlace } from "./PanelCallSection";
import RoomTalk from "@/components/Room/RoomTalk";
import { useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import WatchLimitIndicator from "./WatchLimitIndicator";
import PanelMobilePlanBar from "./PanelMobilePlanBar";
import { useRoomHeaderActions } from "@/components/Room/useRoomHeaderActions";
import PromoBanner from "@/components/Promo/PromoBanner";

const mobileTabRailClass =
  "flex min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-white/[0.035] p-1.5 backdrop-blur-xl scrollbar-hide";
const mobileTabButtonBaseClass =
  "relative flex h-[30px] w-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full p-1.5 text-white transition-colors duration-200";
const desktopTabRailClass =
  "relative grid w-full gap-1 rounded-full bg-white/[0.035] p-1.5";
const desktopTabButtonBaseClass =
  "relative inline-flex min-h-[30px] min-w-0 w-full items-center justify-center overflow-hidden rounded-full p-1.5 text-[14px] leading-none font-medium text-white transition-colors duration-200";
const activeTabPillClass = movmashThemeGradientClass;
const activeTabPillTransition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.82,
} as const;

interface PanelProps {
  /** Phones: where the panel is. "film" and "game" are the hidden panel, with only the mic, camera and faces left. */
  place?: PhoneTalkPlace;
  /** A phone's keyboard is up: only the chat, so there is something of it to see. */
  typing?: boolean;
  onOpenChat: (start: "text" | "emoji") => void;
}

const Panel = ({ place = "panel", typing = false, onOpenChat }: PanelProps) => {
  const bar = place !== "panel";
  const [activeTab, setActiveTab] = useState<Tabs>(Tabs.CHAT);
  const [, setTabDirection] = useState(0);
  const locale = useLocale();
  const [tabEmblaRef, tabEmblaApi] = useEmblaCarousel({
    align: "start",
    // Without it every tab but the chat is blank in Arabic: the slides move off the wrong side.
    direction: isRtlLocale(locale) ? "rtl" : "ltr",
    dragFree: false,
    containScroll: "trimSnaps",
  });

  const { isJoined } = useRoomContext();
  const desktop = useIsDesktopRoom();
  const { copied, copyLink, openPlans, plansDialog, askToLeave, leaveDialog } = useRoomHeaderActions();
  const roomState = useSelector((state: RootState) => state.room);
  const host = roomState.host;

  const tPanel = useTranslations("panel");
  const tCommon = useTranslations("common");
  const tRoom = useTranslations("room");

  const visibleTabs = useMemo(() => {
    const isStreaming = roomState.playlist.some((item) => item.type === "stream");
    const isActivity = roomState.playlist.some((item) => item.type === "activity");

    return Object.values(Tabs).filter((tab) => {
      if (tab === Tabs.PLAYLIST) {
        // Nothing to queue in an activity room — the game is the content.
        if (isActivity) return false;
        return isStreaming ? host : true;
      }
      return true;
    });
  }, [roomState.playlist, host]);

  const activeTabIndex = visibleTabs.indexOf(activeTab);

  const onTabSelect = useCallback(() => {
    if (!tabEmblaApi) return;
    const selectedIndex = tabEmblaApi.selectedScrollSnap();
    const nextTab = visibleTabs[selectedIndex];
    if (!nextTab) return;
    const nextDirection =
      selectedIndex === activeTabIndex ? 0 : selectedIndex > activeTabIndex ? 1 : -1;
    setTabDirection(nextDirection);
    setActiveTab(nextTab);
  }, [tabEmblaApi, visibleTabs, activeTabIndex]);

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.includes(activeTab)) {
      setTabDirection(0);
      setActiveTab(visibleTabs[0]);
      if (tabEmblaApi) {
        tabEmblaApi.scrollTo(0);
      }
    }
  }, [activeTab, visibleTabs, tabEmblaApi]);

  useEffect(() => {
    if (!tabEmblaApi) return;
    onTabSelect();
    tabEmblaApi.on("select", onTabSelect);
    tabEmblaApi.on("reInit", onTabSelect);
    return () => {
      tabEmblaApi.off("select", onTabSelect);
      tabEmblaApi.off("reInit", onTabSelect);
    };
  }, [tabEmblaApi, onTabSelect]);

  useEffect(() => {
    if (!tabEmblaApi) return;
    if (activeTabIndex === -1) return;
    if (tabEmblaApi.selectedScrollSnap() !== activeTabIndex) {
      tabEmblaApi.scrollTo(activeTabIndex);
    }
  }, [tabEmblaApi, activeTabIndex]);

  // The bar under a game opens the chat, whatever tab was open last.
  useEffect(() => {
    if (place !== "game") return;
    setActiveTab(Tabs.CHAT);
    tabEmblaApi?.scrollTo(0, true);
  }, [place, tabEmblaApi]);

  const renderTabContent = (tab: Tabs) => {
    switch (tab) {
      case Tabs.PLAYLIST:
        return <PlaylistTab />;
      case Tabs.PEOPLE:
        return <PeopleTab />;
      case Tabs.SETTINGS:
        return <SettingTab />;
      default:
        return <ChatTab typing={typing} />;
    }
  };

  const getTabIcon = (tab: Tabs, size = 18) => {
    switch (tab) {
      case Tabs.CHAT: return <LuMessageCircle size={size} />;
      case Tabs.PEOPLE: return <LuUsers size={size} />;
      case Tabs.SETTINGS: return <LuSettings size={size} />;
      case Tabs.PLAYLIST: return <LuListVideo size={size} />;
      default: return <LuMessageCircle size={size} />;
    }
  };

  /** The rail is about 300 px wide: "Lista de Reproducción" does not fit, "Lista" does. */
  const getShortTabLabel = (tab: Tabs) => {
    if (tab === Tabs.PLAYLIST) return tPanel("playlist.tab");
    if (tab === Tabs.SETTINGS) return tPanel("settings.tab");
    return getTabLabel(tab);
  };

  const getTabLabel = (tab: Tabs) => {
    switch (tab) {
      case Tabs.CHAT: return tPanel("chat.title");
      case Tabs.PEOPLE: return tPanel("people.title");
      case Tabs.SETTINGS: return tPanel("settings.title");
      case Tabs.PLAYLIST: return tPanel("playlist.title");
      default: return tab;
    }
  };

  const getTabTone = (tab: Tabs) => {
    switch (tab) {
      case Tabs.CHAT:
        return {
          activePill: activeTabPillClass,
          inactiveText: "text-white/46 hover:text-white/76",
          icon: "text-fuchsia-200",
        };
      case Tabs.PEOPLE:
        return {
          activePill: activeTabPillClass,
          inactiveText: "text-white/46 hover:text-white/76",
          icon: "text-cyan-200",
        };
      case Tabs.SETTINGS:
        return {
          activePill: activeTabPillClass,
          inactiveText: "text-white/46 hover:text-white/76",
          icon: "text-amber-200",
        };
      case Tabs.PLAYLIST:
        return {
          activePill: activeTabPillClass,
          inactiveText: "text-white/46 hover:text-white/76",
          icon: "text-emerald-200",
        };
      default:
        return {
          activePill: activeTabPillClass,
          inactiveText: "text-white/46 hover:text-white/76",
          icon: "text-white",
        };
    }
  };

  const selectTab = (nextTab: Tabs) => {
    const nextIndex = visibleTabs.indexOf(nextTab);

    if (nextIndex === -1) {
      return;
    }

    if (nextTab !== activeTab) {
      setTabDirection(nextIndex > activeTabIndex ? 1 : -1);
      setActiveTab(nextTab);
    }

    if (tabEmblaApi) {
      tabEmblaApi.scrollTo(nextIndex);
    }
  };





  return (
    <div className={`relative flex w-full flex-col overflow-hidden bg-transparent ${bar ? "h-full px-3 py-2.5" : "h-full px-3 py-3 room:px-2 room:py-3.5"}`}>
      <div className={`pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent room:hidden ${bar ? "hidden" : ""}`} />


      <div className="relative z-30 flex flex-col h-full w-full">
        {leaveDialog}
        {plansDialog}

        {/* ============================================== */}
        {/* MOBILE VIEW - Unified Compact Header (shown on mobile devices, even in landscape) */}
        {/* ============================================== */}
        <div className={`flex items-center justify-between gap-2 mb-3 w-full room:hidden ${bar || typing ? "hidden" : ""}`}>
          {/* Left: Logo */}
          <div className="relative flex-shrink-0 max-room:landscape:hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-rose-500/20 via-pink-500/20 to-fuchsia-500/20 rounded-full blur-md opacity-50"></div>
            <Image
              src={constants.assets.logo}
              alt="Movmash"
              width={26}
              height={26}
              className="relative"
            />
          </div>

          {/* Center: Navigation Tabs - Move to right side */}


          {/* Right: Actions (Link, Leave, Avatar) */}
          <div className="flex items-center gap-1.5 max-room:landscape:w-full max-room:landscape:justify-between max-room:landscape:gap-1">
            {/* Copy Link */}
            <div className={mobileTabRailClass}>
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab;
                const tabTone = getTabTone(tab);
                return (
                  <button
                    key={tab}
                    onClick={() => selectTab(tab)}
                    className={`${mobileTabButtonBaseClass} ${isActive ? "text-white" : tabTone.inactiveText
                      }`}
                    aria-pressed={isActive}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="panel-active-pill"
                        className={`pointer-events-none absolute inset-0 rounded-full ${tabTone.activePill}`}
                        transition={activeTabPillTransition}
                      />
                    ) : null}
                    <span className={`relative z-10 ${isActive ? "" : "opacity-90"}`}>
                      {getTabIcon(tab, 18)}
                    </span>
                    <span className="sr-only">{getTabLabel(tab)}</span>
                  </button>
                );
              })}
            </div>
            <PanelHeaderActionButton
              onClick={copyLink}
              className="bg-white/5 text-white/60 hover:text-white"
              aria-label={tCommon("copyLink")}
            >
              {copied ? <LuCheck size={15} className="text-green-400" /> : <LuLink size={15} />}
            </PanelHeaderActionButton>

            <PanelHeaderActionButton
              onClick={openPlans}
              className="bg-amber-500/10 text-amber-300 hover:text-amber-200"
              aria-label={tRoom("bar.plans")}
            >
              <LuCrown size={15} />
            </PanelHeaderActionButton>

            {/* Leave */}
            <PanelHeaderActionButton
              onClick={askToLeave}
              className="bg-red-500/10 text-red-400 hover:text-red-300"
              aria-label={tPanel("leaveParty")}
            >
              <LuLogOut size={15} />
            </PanelHeaderActionButton>

            <div className="pl-0.5">
              <AvatarDropdown size={28} onOpenPlans={openPlans} />
            </div>
          </div>
        </div>


        {/* ============================================== */}
        {/* DESKTOP VIEW - The tabs, under the talk row and the minutes card (their `order`). The rest of the
            header is in RoomTopBar. */}
        {/* ============================================== */}
        <div className={`order-1 mb-3 hidden px-2 ${typing ? "" : "room:block"}`}>
          <div>
            <div
              className={desktopTabRailClass}
              style={{ gridTemplateColumns: `repeat(${visibleTabs.length}, minmax(0, auto))` }}
            >
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab;
                const tabTone = getTabTone(tab);

                return (
                  <button
                    key={tab}
                    onClick={() => selectTab(tab)}
                    className={`${desktopTabButtonBaseClass} ${isActive ? "text-white" : tabTone.inactiveText
                      }`}
                    aria-pressed={isActive}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="panel-active-pill"
                        className={`pointer-events-none absolute inset-0 rounded-full ${tabTone.activePill}`}
                        transition={activeTabPillTransition}
                      />
                    ) : null}
                    <span className="relative z-10 whitespace-nowrap">{getShortTabLabel(tab)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Call section — below tabs, above chat ────────────────────── */}
        {isJoined && !bar && !typing && <div className="max-room:landscape:hidden"><PromoBanner variant="pill" /></div>}
        {isJoined && !bar && !typing && <PanelMobilePlanBar />}
        {isJoined && (
          // One or the other, never both hidden by CSS: a face tile plays that person's voice.
          desktop ? !typing && <RoomTalk /> : <PanelCallSection place={place} quiet={typing} onOpenChat={onOpenChat} />
        )}
        {isJoined && (
          <div className={typing ? "hidden" : "contents"}>
            <WatchLimitIndicator />
          </div>
        )}


        {/* Content Area (Shared) */}
        <div className={`order-2 flex-1 overflow-hidden room:px-2 ${bar ? "hidden" : ""}`}>
          <div className="h-full overflow-hidden" ref={tabEmblaRef}>
            <div className="flex h-full touch-pan-y select-none">
              {visibleTabs.map((tab) => (
                <div key={tab} className="min-w-0 flex-[0_0_100%] h-full">
                  {renderTabContent(tab)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Panel;
