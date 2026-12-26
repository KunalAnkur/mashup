"use client";

import { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback, type ReactNode } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useSelector } from "react-redux";
import { isMobile } from "react-device-detect";
import type { EmojiClickData, Theme } from "emoji-picker-react";

import { useChatContext } from "@/context/ChatContext";
import { useRoomContext } from "@/context/RoomContext";
import { useSocket } from "@/context/SocketContext";
import { RootState } from "@/lib/store";
import { ChatGif, ChatMessage, ReactionType } from "@/types/chatTypes";
import { gifShared, gifsAvailable } from "@/lib/klipy";
import { trackGifSent } from "@/lib/analytics";
import { GifPicker } from "./GifPicker";
import { showError } from "@/utils/toast";
import { useTranslations } from "@/i18n/I18nProvider";
import { getEmailPrefix, isGenericName } from "@/utils/chatName";

import { SystemMessage } from "./SystemMessage";
import { UserMessage } from "./UserMessage";
import { StatusBanner } from "./StatusBanner";
import { PinnedMessageBanner } from "./PinnedMessageBanner";
import { TypingIndicator } from "./TypingIndicator";
import { ChatSeats, EmptyState } from "./EmptyState";
import RoomInviteCard from "@/components/Room/RoomInviteCard";
import { useCopyRoomLink } from "@/components/Room/useCopyRoomLink";
import { ChatInput } from "./ChatInput";
import { ReactionBar } from "./ReactionBar";
import { RoomLinkCard, useRoomLink } from "@/components/OurSpace/RoomLinkCard";
import { isDesktopRoom, useIsDesktopRoom } from "@/components/Room/useIsDesktopRoom";
import { RoomStreakLine, useRoomTogether } from "@/components/OurSpace/RoomStreakBar";
import { RoomMomentLine, useNewMoments, useRoomCouple } from "@/components/OurSpace/RoomNight";

import { useChatMessages } from "./hooks/useChatMessages";
import { useMessagePlacement } from "./hooks/useMessagePlacement";
import { getUserColor, getCurrentUserReaction, getReactionOwnerKey, isNearBottom } from "./utils";
import {
  getSystemMessageDisplayName,
  translateSystemMessage,
  isJoinLeaveMessage,
  isHostControlMessage,
} from "./systemMessageUtils";
import {
  PIN_MESSAGE_CHAR_LIMIT,
  MAX_TEXTAREA_LINES,
  AUTO_SCROLL_THRESHOLD,
  DEFAULT_REACTIONS,
  MESSAGE_REACTION_DETAILS_APPROX_WIDTH,
  MESSAGE_REACTION_DETAILS_VIEWPORT_PADDING,
} from "./constants";
import { MessageReactionPlacement, ActiveReactionDetails, MessageActionPlacement } from "./types";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center p-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/30"></div>
    </div>
  ),
});

/** `typing`: a phone's keyboard is up, so the reactions make room for the messages. */
const ChatTab = ({ typing = false }: { typing?: boolean }) => {
  // State
  const [showEmojis, setShowEmojis] = useState(false);
  const [showGifs, setShowGifs] = useState(false);
  const [showReactions, setShowReactions] = useState(true);
  const [activeReactionMessageId, setActiveReactionMessageId] = useState<string | null>(null);
  const [activeReactionPlacement, setActiveReactionPlacement] =
    useState<MessageReactionPlacement>("top");
  const [activeReactionDetails, setActiveReactionDetails] =
    useState<ActiveReactionDetails>(null);
  const [messageActionPlacements, setMessageActionPlacements] = useState<
    Record<string, MessageActionPlacement>
  >({});
  const [messageInput, setMessageInput] = useState("");
  const [pinActionLoadingId, setPinActionLoadingId] = useState<string | null>(null);
  // Touch-only: which message currently has its react/pin bar revealed (tap to toggle).
  const [revealedActionsMessageId, setRevealedActionsMessageId] = useState<string | null>(null);
  const [pinnedReactions, setPinnedReactions] = useState<ReactionType[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("pinnedReactions");
      return saved ? JSON.parse(saved) : DEFAULT_REACTIONS;
    }
    return DEFAULT_REACTIONS;
  });
  const [animatingReaction, setAnimatingReaction] = useState<ReactionType | null>(null);

  // Refs
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const messageBubbleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const chatRootRef = useRef<HTMLDivElement>(null);

  // Context and hooks
  const { socket } = useSocket();
  const user = useSelector((state: RootState) => state.auth.user);
  const panelCollapsed = useSelector((state: RootState) => state.room.settings.panelCollapsed);
  const { participants, isHost } = useRoomContext();
  const t = useTranslations("panel.chat");
  const desktop = useIsDesktopRoom();
  const { copied, copyLink } = useCopyRoomLink();
  const tToast = useTranslations("toast");
  const tCommon = useTranslations("common");

  const {
    messages,
    typingUsers,
    sendMessage,
    sendReaction,
    pinMessage,
    unpinMessage,
    pinnedMessage,
    toggleMessageReaction,
    handleTyping,
    stopTyping,
    isJoined,
    isLoading,
    isConnected,
  } = useChatContext();

  const { isCurrentUserMessage, isSameUser, latestMessageNameByUserId } = useChatMessages(messages);
  const { updateMessageReactionPlacement } = useMessagePlacement(
    messages,
    messageBubbleRefs,
    messagesContainerRef,
    setMessageActionPlacements,
    setActiveReactionPlacement
  );

  const currentReactionOwnerKey = user?.email?.trim().toLowerCase() || socket?.id || "";

  // Save pinned reactions to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("pinnedReactions", JSON.stringify(pinnedReactions));
    }
  }, [pinnedReactions]);

  // Our space puts two things in the chat like messages: the "Watching with Theo? · Link" card,
  // and the "20 min together · today counts" line. Each stays after the message that was last
  // when it appeared, and later messages go below it.
  const roomLink = useRoomLink();
  const roomLinkShown = roomLink.view.state !== "none";
  const roomLinkSpot = useChatSpot(roomLinkShown, messages);
  const roomTogether = useRoomTogether();
  const streakLineShown = roomTogether.countedHere !== null;
  const streakLineSpot = useChatSpot(streakLineShown, messages);
  // …and a line for each moment saved while here ("Theo saved 18:05 · in Memories").
  const newMoments = useNewMoments();
  const { partnerName } = useRoomCouple();
  const momentSpots = useChatSpots(
    newMoments.map(({ moment }) => moment.id),
    messages
  );
  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    if ((roomLinkShown || streakLineShown || newMoments.length) && container && shouldAutoScrollRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [roomLinkShown, roomLink.view.state, streakLineShown, newMoments.length]);
  const ourSpaceItems = [
    roomLinkShown && {
      spot: roomLinkSpot,
      node: <RoomLinkCard key="our-space-room-link" view={roomLink.view} roomId={roomLink.roomId} />,
    },
    streakLineShown && {
      spot: streakLineSpot,
      node: <RoomStreakLine key="our-space-streak-line" goalMinutes={roomTogether.countedHere ?? 0} />,
    },
    ...newMoments.map(({ moment, mine }) => ({
      spot: momentSpots[moment.id] ?? { after: undefined, anchored: false },
      node: <RoomMomentLine key={`our-space-moment-${moment.id}`} moment={moment} mine={mine} partnerName={partnerName} />,
    })),
  ].filter((item): item is { spot: ChatSpot; node: JSX.Element } => Boolean(item));
  const ourSpaceAt = (where: "top" | "end" | string) =>
    ourSpaceItems
      .filter(({ spot }) =>
        where === "top" ? spot.after === null : where === "end" ? !spot.anchored : spot.after === where
      )
      .map(({ node }) => node);

  // Auto-scroll on new messages
  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    if (!shouldAutoScrollRef.current) return;

    // On every change, not only a new message: a reaction under the last one makes it taller.
    container.scrollTop = container.scrollHeight;
  }, [messages]);

  const listHeightRef = useRef(0);
  // The panel gets shorter when faces come over it: stay at the newest message.
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      listHeightRef.current = container.clientHeight;
      if (shouldAutoScrollRef.current) container.scrollTop = container.scrollHeight;
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Handle scroll to track auto-scroll state
  const handleMessagesScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;

    // Only the person's own scrolling counts, not the list changing its height.
    if (container.clientHeight === listHeightRef.current) {
      shouldAutoScrollRef.current = isNearBottom(container, AUTO_SCROLL_THRESHOLD);
    }

    if (activeReactionMessageId) {
      setActiveReactionMessageId(null);
    }

    if (activeReactionDetails) {
      setActiveReactionDetails(null);
    }

    if (revealedActionsMessageId) {
      setRevealedActionsMessageId(null);
    }
  };

  /**
   * The emoji picker is portalled to <body> (see the render below), so it needs real viewport
   * coordinates: as wide as the chat column, sitting just above the input.
   */
  const [isMounted, setIsMounted] = useState(false);
  const [emojiAnchor, setEmojiAnchor] = useState<{
    left: number;
    width: number;
    bottom: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const updateEmojiAnchor = useCallback(() => {
    const root = chatRootRef.current;
    if (!root) return;

    const rootRect = root.getBoundingClientRect();
    const inputTop = inputRef.current?.getBoundingClientRect().top ?? rootRect.bottom;

    // On a phone it fills the panel over the message box, and leaves the film in sight.
    const panelTop = root.closest('[data-motion="panel"]')?.getBoundingClientRect().top ?? 0;
    const next = {
      left: rootRect.left,
      width: rootRect.width,
      bottom: Math.max(12, window.innerHeight - inputTop + 8),
      height: isDesktopRoom() ? 400 : Math.min(400, Math.max(200, inputTop - panelTop - 16)),
    };

    // Scroll fires far more often than the input actually moves — keep the same object when
    // nothing changed so a scrolling chat doesn't re-render the picker.
    setEmojiAnchor((prev) =>
      prev &&
      prev.left === next.left &&
      prev.width === next.width &&
      prev.bottom === next.bottom &&
      prev.height === next.height
        ? prev
        : next
    );
  }, []);

  // Before paint, so it never lands at a stale position for a frame.
  useLayoutEffect(() => {
    if (!showEmojis) return;
    updateEmojiAnchor();
  }, [showEmojis, updateEmojiAnchor]);

  // The input moves as the composer grows or the panel resizes; capture phase because the
  // scrolling happens on the panel's inner containers rather than on window.
  useEffect(() => {
    if (!showEmojis) return;

    window.addEventListener("resize", updateEmojiAnchor);
    window.addEventListener("scroll", updateEmojiAnchor, true);

    return () => {
      window.removeEventListener("resize", updateEmojiAnchor);
      window.removeEventListener("scroll", updateEmojiAnchor, true);
    };
  }, [showEmojis, updateEmojiAnchor]);

  // Handle click outside for emoji picker and reaction overlays
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        showEmojis &&
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(target) &&
        !inputRef.current?.contains(target) &&
        !(event.target as HTMLElement).closest("[data-emoji-button]")
      ) {
        setShowEmojis(false);
      }

      if (activeReactionMessageId) {
        const activeBubble = messageBubbleRefs.current[activeReactionMessageId];
        if (activeBubble && !activeBubble.contains(target)) {
          setActiveReactionMessageId(null);
        }
      }

      if (activeReactionDetails) {
        const activeBubble = messageBubbleRefs.current[activeReactionDetails.messageId];
        if (activeBubble && !activeBubble.contains(target)) {
          setActiveReactionDetails(null);
        }
      }

      if (revealedActionsMessageId) {
        const activeBubble = messageBubbleRefs.current[revealedActionsMessageId];
        if (activeBubble && !activeBubble.contains(target)) {
          setRevealedActionsMessageId(null);
        }
      }
    };

    if (
      showEmojis ||
      activeReactionMessageId ||
      activeReactionDetails ||
      revealedActionsMessageId
    ) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showEmojis, activeReactionMessageId, activeReactionDetails, revealedActionsMessageId]);

  // Handle viewport changes for reaction picker
  useEffect(() => {
    if (!activeReactionMessageId) return;

    const handleViewportChange = () => {
      if (activeReactionMessageId) {
        updateMessageReactionPlacement(activeReactionMessageId);
      }
    };

    const containerElement = messagesContainerRef.current;
    window.addEventListener("resize", handleViewportChange);
    containerElement?.addEventListener("scroll", handleViewportChange, { passive: true });

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      containerElement?.removeEventListener("scroll", handleViewportChange);
    };
  }, [activeReactionMessageId, updateMessageReactionPlacement]);

  // Handle viewport scroll for reaction overlays
  useEffect(() => {
    if (!activeReactionMessageId && !activeReactionDetails) return;

    const handleViewportScroll = () => {
      setActiveReactionMessageId(null);
      setActiveReactionDetails(null);
    };

    window.addEventListener("scroll", handleViewportScroll, true);

    return () => {
      window.removeEventListener("scroll", handleViewportScroll, true);
    };
  }, [activeReactionDetails, activeReactionMessageId]);

  // Typing display names
  const typingDisplayNames = useMemo(() => {
    const resolvedNames = typingUsers
      .map((typingUser) => {
        const participant = participants.find(
          (roomUser) => roomUser.socketId === typingUser.userId
        );
        const participantName = participant?.username || participant?.name || "";
        if (!isGenericName(participantName)) {
          return participantName;
        }

        const recentMessageName = latestMessageNameByUserId.get(typingUser.userId);
        if (recentMessageName && !isGenericName(recentMessageName)) {
          return recentMessageName;
        }

        if (!isGenericName(typingUser.userName)) {
          return typingUser.userName;
        }

        const participantEmailPrefix = getEmailPrefix(participant?.email);
        if (participantEmailPrefix) {
          return participantEmailPrefix;
        }

        return tCommon("user");
      })
      .filter((name) => name.trim().length > 0);

    return Array.from(new Set(resolvedNames));
  }, [typingUsers, participants, latestMessageNameByUserId, tCommon]);

  // Handlers
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setMessageInput((prev) => prev + emojiData.emoji);
  };

  const handleSendMessage = async () => {
    const trimmedMessage = messageInput.trim();
    if (!trimmedMessage || !isJoined) return;

    setMessageInput("");
    stopTyping();
    if (inputRef.current && inputRef.current instanceof HTMLTextAreaElement) {
      inputRef.current.style.height = "20px";
    }

    const result = await sendMessage(trimmedMessage);
    if (!result.success) {
      setMessageInput(trimmedMessage);
      console.error("Failed to send message:", result.error);
      showError(tToast("failedToSendMessage"), tToast("checkConnection"));
    }
  };

  const [phonePanel, setPhonePanel] = useState<HTMLElement | null>(null);
  const toggleGifs = () => {
    if (isMobile && !showGifs) inputRef.current?.blur();
    setPhonePanel(chatRootRef.current?.closest<HTMLElement>("[data-panel-body]") ?? null);
    setShowEmojis(false);
    setShowGifs(!showGifs);
  };
  // A panel that is put away and opened again starts with the messages.
  useEffect(() => {
    if (panelCollapsed) setShowGifs(false);
  }, [panelCollapsed]);

  const handleGifPick = async (gif: ChatGif, query: string) => {
    setShowGifs(false);
    shouldAutoScrollRef.current = true;
    const result = await sendMessage("GIF", gif);
    if (!result.success) {
      console.error("Failed to send GIF:", result.error);
      showError(tToast("failedToSendMessage"), tToast("checkConnection"));
      return;
    }
    gifShared(gif, query);
    trackGifSent(query ? "search" : "popular");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;

    if (!isMobile) {
      const lines = value.split("\n");
      if (lines.length > MAX_TEXTAREA_LINES) {
        return;
      }
    }

    setMessageInput(value);
    if (value.trim()) {
      setShowGifs(false);
      handleTyping();
    } else {
      stopTyping();
    }
  };

  const handleTextareaInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.target as HTMLTextAreaElement;
    target.style.height = "20px";
    target.style.height = Math.min(target.scrollHeight, 240) + "px";
  };

  const handlePinFromMessage = async (message: ChatMessage) => {
    if (!isHost || !message?.id) return;

    const normalizedLength = message.message.trim().length;
    if (normalizedLength === 0 || normalizedLength > PIN_MESSAGE_CHAR_LIMIT) {
      showError(
        t("pinMessageErrorTitle"),
        t("pinMessageLengthError", { max: String(PIN_MESSAGE_CHAR_LIMIT) })
      );
      return;
    }

    setPinActionLoadingId(message.id);

    const isAlreadyPinned = pinnedMessage?.id === message.id;
    const response = isAlreadyPinned ? await unpinMessage() : await pinMessage(message.id);

    setPinActionLoadingId(null);

    if (!response.success) {
      showError(t("pinMessageErrorTitle"), t("pinMessageErrorFallback"));
    }
  };

  const handleUnpinFromBanner = async () => {
    if (!isHost || !pinnedMessage) return;

    setPinActionLoadingId(pinnedMessage.id);
    const response = await unpinMessage();
    setPinActionLoadingId(null);

    if (!response.success) {
      showError(t("pinMessageErrorTitle"), t("pinMessageErrorFallback"));
    }
  };

  const handleMessageReactionSelect = (messageId: string, emoji: ReactionType) => {
    toggleMessageReaction(messageId, emoji);
    setActiveReactionMessageId(null);
    setActiveReactionDetails(null);
    setRevealedActionsMessageId(null);
  };

  const handleToggleMessageActions = (messageId: string) => {
    setActiveReactionDetails(null);
    setRevealedActionsMessageId((current) =>
      current === messageId ? null : messageId
    );
  };

  const handleReactionPickerToggle = (messageId: string) => {
    setActiveReactionDetails(null);
    setActiveReactionMessageId((current) => {
      if (current === messageId) {
        return null;
      }

      updateMessageReactionPlacement(messageId);
      return messageId;
    });
  };

  const handleReactionDetailsToggle = (
    messageId: string,
    emoji: ReactionType,
    popupAlign: "start" | "end"
  ) => {
    setActiveReactionMessageId(null);
    setActiveReactionDetails((current) => {
      if (current?.messageId === messageId && current.emoji === emoji) {
        return null;
      }

      return { messageId, emoji, popupAlign };
    });
  };

  const resolveReactionDetailsAlign = (triggerRect: DOMRect): "start" | "end" => {
    if (typeof window === "undefined") {
      return "start";
    }

    const requiredWidth =
      MESSAGE_REACTION_DETAILS_APPROX_WIDTH + MESSAGE_REACTION_DETAILS_VIEWPORT_PADDING;
    const availableRight =
      window.innerWidth - triggerRect.left - MESSAGE_REACTION_DETAILS_VIEWPORT_PADDING;
    const availableLeft = triggerRect.right - MESSAGE_REACTION_DETAILS_VIEWPORT_PADDING;

    if (availableRight >= requiredWidth) {
      return "start";
    }

    if (availableLeft >= requiredWidth) {
      return "end";
    }

    return availableRight >= availableLeft ? "start" : "end";
  };

  const handleReactionClick = (emoji: ReactionType) => {
    setAnimatingReaction(emoji);
    sendReaction(emoji);
    setTimeout(() => {
      setAnimatingReaction(null);
    }, 600);
  };

  const handleReactionsChange = (newReactions: ReactionType[]) => {
    setPinnedReactions(newReactions);
  };

  // Get user display name for user messages
  const getUserDisplayName = (msg: ChatMessage): string => {
    let displayUserName = msg.userName || "Unknown User";

    if (isCurrentUserMessage(msg)) {
      const currentUsername = user?.username || user?.name || "";
      if (currentUsername) displayUserName = currentUsername;
    }

    if ((!displayUserName || displayUserName === "Unknown User") && msg.userEmail) {
      const emailUsername = msg.userEmail.split("@")[0];
      if (emailUsername) displayUserName = emailUsername;
    }

    return displayUserName === "Unknown User" ? tCommon("user") : displayUserName;
  };

  const others = participants.filter((person) => person.socketId !== socket?.id);
  // As in RoomInviteCard: only the host has a room worth inviting to.
  const canInvite = isHost && isJoined && others.length === 0;
  const seats = (
    <ChatSeats
      faces={[
        { key: "me", name: user?.name || user?.username || "", photo: user?.profile },
        ...others.slice(0, 2).map((person) => ({ key: person.socketId, name: person.name || person.username || "", photo: person.profile })),
      ]}
      onInvite={canInvite ? copyLink : undefined}
      invited={copied}
      inviteLabel={tCommon(copied ? "linkCopied" : "copyLink")}
    />
  );

  return (
    <div ref={chatRootRef} className="flex flex-col h-full w-full gap-3 overflow-visible">
      {!isConnected && <StatusBanner type="connecting" message={t("connectingToChat")} />}
      {isLoading && <StatusBanner type="loading" message={t("joiningChatRoom")} />}
      {pinnedMessage && (
        <PinnedMessageBanner
          pinnedMessage={pinnedMessage}
          isHost={isHost}
          pinActionLoadingId={pinActionLoadingId}
          onUnpin={handleUnpinFromBanner}
          t={t}
        />
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
      {/* In the messages' place on a computer. On a phone over the whole panel, under the film. */}
      {showGifs && (desktop || !phonePanel
        ? <GifPicker phone={false} onPick={handleGifPick} onClose={() => setShowGifs(false)} />
        : createPortal(<GifPicker phone onPick={handleGifPick} onClose={() => setShowGifs(false)} />, phonePanel))}
      <div
        ref={messagesContainerRef}
        onScroll={handleMessagesScroll}
        className={`${showGifs ? "invisible" : ""} flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-3 pe-1 pt-6 [mask-image:linear-gradient(transparent,#000_22px)] scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent`}
      >
        {messages.length === 0 && isJoined && !isLoading && ourSpaceItems.length === 0 && (
          <EmptyState message={t("noMessages")} seats={seats} action={desktop && canInvite && <RoomInviteCard underText />} />
        )}

        {ourSpaceAt("top")}

        {messages.map((msg, i) => {
          if (!msg || !msg.message) return null;
          const after = msg.id ? ourSpaceAt(msg.id) : [];
          const withLinkCard = (node: ReactNode) => (after.length > 0 ? [node, ...after] : node);

          const isCurrentUser = isCurrentUserMessage(msg);
          const isSystemMessage = msg.type === "system";
          const prevMessage = i > 0 ? messages[i - 1] : null;
          const isGroupedMessage = !!(prevMessage && isSameUser(msg, prevMessage) && !isSystemMessage);

          if (isSystemMessage) {
            const displayName = getSystemMessageDisplayName(msg, isCurrentUser, user);
            const displayMessage = translateSystemMessage(msg, isCurrentUser, user, t, tCommon);

            return withLinkCard(
              <SystemMessage
                key={msg.id || i}
                message={msg}
                displayName={displayName}
                displayMessage={displayMessage}
                isJoinLeaveMessage={isJoinLeaveMessage(msg)}
                isHostControlMessage={isHostControlMessage(msg)}
                t={t}
              />
            );
          }

          const displayUserName = getUserDisplayName(msg);
          const userColor = getUserColor(displayUserName);
          const canPinMessage =
            msg.type === "user" &&
            msg.message.trim().length > 0 &&
            msg.message.trim().length <= PIN_MESSAGE_CHAR_LIMIT;
          const showPinAction = isHost && msg.type === "user" && !msg.gif && msg.message.trim().length > 0;
          const isPinnedMessage = pinnedMessage?.id === msg.id;
          const hasActiveReactionPicker = activeReactionMessageId === msg.id;
          const hasActiveReactionDetails = activeReactionDetails?.messageId === msg.id;
          const pinButtonTitle = !canPinMessage
            ? t("pinMessageLengthError", { max: String(PIN_MESSAGE_CHAR_LIMIT) })
            : isPinnedMessage
              ? t("unpinMessage")
              : t("pinMessage");
          const selectedMessageReaction = getCurrentUserReaction(msg, currentReactionOwnerKey);

          return withLinkCard(
            <UserMessage
              key={msg.id || i}
              message={msg}
              isOwn={isCurrentUser}
              displayUserName={displayUserName}
              userColor={userColor}
              isGroupedMessage={isGroupedMessage}
              showPinAction={showPinAction}
              canPinMessage={canPinMessage}
              isPinnedMessage={isPinnedMessage}
              pinButtonTitle={pinButtonTitle}
              hasActiveReactionPicker={hasActiveReactionPicker}
              hasActiveReactionDetails={hasActiveReactionDetails}
              selectedMessageReaction={selectedMessageReaction}
              activeReactionPlacement={activeReactionPlacement}
              activeReactionDetails={activeReactionDetails}
              messageActionPlacements={messageActionPlacements}
              isJoined={isJoined}
              pinActionLoadingId={pinActionLoadingId}
              currentReactionOwnerKey={currentReactionOwnerKey}
              actionsRevealed={revealedActionsMessageId === msg.id}
              onToggleActions={handleToggleMessageActions}
              onReactionPickerToggle={handleReactionPickerToggle}
              onPinMessage={handlePinFromMessage}
              onMessageReactionSelect={handleMessageReactionSelect}
              onReactionDetailsToggle={handleReactionDetailsToggle}
              resolveReactionDetailsAlign={resolveReactionDetailsAlign}
              messageBubbleRef={(element) => {
                messageBubbleRefs.current[msg.id] = element;
              }}
              t={t}
              tCommon={tCommon}
            />
          );
        })}

        {ourSpaceAt("end")}

        {/* Only room lines so far ("joined", "started the video"). One written message and it is gone.
            Never on phones: the link button over the chat is enough there. */}
        {desktop && (messages.length > 0 || ourSpaceItems.length > 0) && messages.every((message) => message.type === "system") && (
          <RoomInviteCard seats={messages.length + ourSpaceItems.length <= 4 && seats} />
        )}

        <TypingIndicator typingDisplayNames={typingDisplayNames} t={t} />
      </div>
      </div>

      {/*
        Portalled to <body>, and positioned from the chat column's own rect.
        In place it was absolutely positioned against the Embla tab track — a transformed
        element, so it became the containing block — and the panel's `overflow-hidden` then
        clipped it, which is how the picker ended up buried under the call tiles. z-[1200]
        clears the panel and the floating call overlay while staying under Modal's 9999.
      */}
      {isMounted &&
        showEmojis &&
        emojiAnchor &&
        createPortal(
        <div
          ref={emojiPickerRef}
          className="fixed rounded-xl md:rounded-2xl animate-slide-up z-[1200] overflow-hidden emoji-picker-container"
          style={{
            left: emojiAnchor.left,
            width: emojiAnchor.width,
            bottom: emojiAnchor.bottom,
            maxWidth: "calc(100vw - 16px)",
          }}
        >
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            theme={"dark" as Theme}
            searchPlaceHolder={t("searchEmojis")}
            width="100%"
            height={emojiAnchor.height}
            previewConfig={{
              showPreview: false,
            }}
            skinTonesDisabled={false}
            searchDisabled={false}
            lazyLoadEmojis={true}
            style={
              {
                "--epr-bg-color": "#1f1f23",
                "--epr-category-label-bg-color": "#1f1f23",
                "--epr-search-input-bg-color": "rgba(255, 255, 255, 0.05)",
                "--epr-search-input-bg-color-active": "rgba(255, 255, 255, 0.1)",
                "--epr-search-input-text-color": "#ffffff",
                "--epr-search-input-placeholder-color": "#9ca3af",
                "--epr-category-icon-active-color": "transparent",
                "--epr-skin-tone-picker-menu-color": "#27272a",
                "--epr-horizontal-padding": "8px",
                "--epr-emoji-size": "24px",
                "--epr-category-padding": "4px",
                "--epr-search-input-height": "32px",
                "--epr-search-input-padding": "6px 10px 6px 32px",
                "--epr-search-input-font-size": "12px",
                "--epr-category-navigation-button-size": "28px",
                "--epr-header-padding": "6px 8px 4px 8px",
                "--epr-category-label-height": "24px",
                "--epr-category-label-padding": "0 8px",
                "--epr-text-color": "#9ca3af",
                "--epr-category-label-text-color": "#9ca3af",
                "--epr-skin-tone-picker-menu-padding": "10px 12px",
                "--epr-skin-tone-picker-menu-border-radius": "8px",
              } as React.CSSProperties
            }
          />
        </div>,
        document.body
      )}

      <div className="shrink-0">
        <ReactionBar
          showReactions={showReactions && !typing && !showGifs}
          pinnedReactions={pinnedReactions}
          animatingReaction={animatingReaction}
          isJoined={isJoined}
          onReactionClick={handleReactionClick}
          onReactionsChange={handleReactionsChange}
        />
        <ChatInput
          messageInput={messageInput}
          showEmojis={showEmojis}
          showGifs={showGifs}
          onToggleGifs={gifsAvailable ? toggleGifs : undefined}
          showReactions={showReactions}
          isJoined={isJoined}
          isLoading={isLoading}
          inputRef={inputRef}
          onInputChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onSendMessage={handleSendMessage}
          onToggleEmojis={() => {
            // A phone has no room for both the keyboard and the emojis.
            if (isMobile && !showEmojis) inputRef.current?.blur();
            setShowGifs(false);
            setShowEmojis(!showEmojis);
          }}
          onToggleReactions={() => setShowReactions(!showReactions)}
          onTextareaInput={handleTextareaInput}
          t={t}
        />
      </div>

      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }

        .epr-skin-tones {
          margin-right: 8px !important;
          margin-left: 10px !important;
          border-radius: 10px !important;
        }

        .epr-skin-tone-select {
          margin-left: 8px !important;
          margin-right: 8px !important;
        }

        @media (max-width: 639px) {
          .emoji-picker-container .epr-emoji-size {
            --epr-emoji-size: 20px !important;
          }
          .emoji-picker-container .EmojiPickerReact {
            --epr-emoji-size: 20px !important;
            --epr-category-navigation-button-size: 24px !important;
            --epr-search-input-height: 28px !important;
            --epr-search-input-font-size: 11px !important;
            --epr-horizontal-padding: 6px !important;
            --epr-category-padding: 3px !important;
            --epr-header-padding: 5px 6px 3px 6px !important;
            --epr-category-label-height: 20px !important;
            --epr-category-label-padding: 0 6px !important;
          }
        }

        @media (min-width: 640px) and (max-width: 767px) {
          .emoji-picker-container {
            min-width: 280px !important;
          }
          .emoji-picker-container .EmojiPickerReact {
            --epr-emoji-size: 22px !important;
            --epr-category-navigation-button-size: 26px !important;
            --epr-search-input-height: 30px !important;
            --epr-search-input-font-size: 11px !important;
            --epr-horizontal-padding: 7px !important;
            --epr-category-padding: 3px !important;
            --epr-header-padding: 5px 7px 3px 7px !important;
            --epr-category-label-height: 22px !important;
            --epr-category-label-padding: 0 7px !important;
          }
        }

        @media (min-width: 768px) and (max-width: 1023px) {
          .emoji-picker-container .EmojiPickerReact {
            --epr-emoji-size: 23px !important;
            --epr-category-navigation-button-size: 27px !important;
            --epr-search-input-height: 31px !important;
            --epr-search-input-font-size: 11.5px !important;
            --epr-horizontal-padding: 7px !important;
            --epr-category-padding: 3px !important;
            --epr-header-padding: 5px 7px 3px 7px !important;
            --epr-category-label-height: 23px !important;
            --epr-category-label-padding: 0 7px !important;
          }
        }

        @media (min-width: 1024px) and (max-width: 1535px) {
          .emoji-picker-container .EmojiPickerReact {
            --epr-emoji-size: 23px !important;
            --epr-category-navigation-button-size: 27px !important;
            --epr-search-input-height: 31px !important;
            --epr-search-input-font-size: 11.5px !important;
            --epr-horizontal-padding: 7px !important;
            --epr-category-padding: 3px !important;
            --epr-header-padding: 5px 7px 3px 7px !important;
            --epr-category-label-height: 23px !important;
            --epr-category-label-padding: 0 7px !important;
          }
        }

        @media (min-width: 1536px) {
        }
      `}</style>
    </div>
  );
};

/** Where an Our space item sits in the chat: after the message that was last when it appeared. */
type ChatSpot = { after: string | null | undefined; anchored: boolean };

function useChatSpot(shown: boolean, messages: ({ id?: string } | null | undefined)[]): ChatSpot {
  const [after, setAfter] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (shown && after === undefined) setAfter(messages.at(-1)?.id ?? null);
    else if (!shown && after !== undefined) setAfter(undefined);
  }, [shown, after, messages]);
  // null = it came first; a message id no longer in the list (scrolled out, deleted) = at the end.
  return { after, anchored: after === null || (after !== undefined && messages.some((m) => m?.id === after)) };
}

/** Where each listed line first appeared (the message that was last then). Outside the component,
 * so a line keeps its place when the chat is mounted again for the other layout. */
const lineSpots = new Map<string, string | null>();

/** useChatSpot for a list of lines with unique keys. */
function useChatSpots(keys: string[], messages: ({ id?: string } | null | undefined)[]): Record<string, ChatSpot> {
  const [, rerender] = useState(0);
  const joined = keys.join(",");
  useEffect(() => {
    let added = false;
    for (const key of joined ? joined.split(",") : []) {
      if (!lineSpots.has(key)) {
        lineSpots.set(key, messages.at(-1)?.id ?? null);
        added = true;
      }
    }
    if (added) rerender((n) => n + 1);
  }, [joined, messages]);
  return Object.fromEntries(
    keys
      .filter((key) => lineSpots.has(key))
      .map((key) => {
        const after = lineSpots.get(key) ?? null;
        return [key, { after, anchored: after === null || messages.some((m) => m?.id === after) }];
      })
  );
}

export default ChatTab;

// Made with Bob
