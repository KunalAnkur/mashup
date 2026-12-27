import { useState } from "react";
import { isMobile } from "react-device-detect";
import { ChatMessage, ReactionType } from "@/types/chatTypes";
import { useLocale } from "@/i18n/I18nProvider";
import { formatChatTime } from "@/utils/timeFormatter";
import MessageReactionPicker from "../MessageReactionPicker";
import { UserAvatar } from "./UserAvatar";
import { reportGif } from "@/lib/klipy";
import { GifImage } from "./GifImage";
import { MessageBubbleActions } from "./MessageBubbleActions";
import { MessageReactionChips } from "./MessageReactionChips";
import { UserColor, MessageActionPlacement, MessageReactionPlacement, ActiveReactionDetails } from "./types";
import {
  chatMessageUserNameClass,
  chatMessageTextClass,
  chatMessageHeaderTimestampClass,
  chatMessageGutterTimestampClass,
} from "./styles";
import { isOnlyEmojis, getMessageReactionGroups } from "./utils";

/** GIFs this person reported: they do not see them again. */
const reportedGifs = new Set<string>();

interface UserMessageProps {
  message: ChatMessage;
  isOwn: boolean;
  displayUserName: string;
  userColor: UserColor;
  isGroupedMessage: boolean;
  showPinAction: boolean;
  canPinMessage: boolean;
  isPinnedMessage: boolean;
  pinButtonTitle: string;
  hasActiveReactionPicker: boolean;
  hasActiveReactionDetails: boolean;
  selectedMessageReaction: ReactionType | null;
  activeReactionPlacement: MessageReactionPlacement;
  activeReactionDetails: ActiveReactionDetails;
  messageActionPlacements: Record<string, MessageActionPlacement>;
  isJoined: boolean;
  pinActionLoadingId: string | null;
  currentReactionOwnerKey: string;
  actionsRevealed: boolean;
  onToggleActions: (messageId: string) => void;
  onReactionPickerToggle: (messageId: string) => void;
  onPinMessage: (message: ChatMessage) => void;
  onMessageReactionSelect: (messageId: string, emoji: ReactionType) => void;
  onReactionDetailsToggle: (
    messageId: string,
    emoji: ReactionType,
    popupAlign: "start" | "end"
  ) => void;
  resolveReactionDetailsAlign: (triggerRect: DOMRect) => "start" | "end";
  messageBubbleRef: (element: HTMLDivElement | null) => void;
  t: (key: string) => string;
  tCommon: (key: string) => string;
}

export const UserMessage = ({
  message,
  isOwn,
  displayUserName,
  userColor,
  isGroupedMessage,
  showPinAction,
  canPinMessage,
  isPinnedMessage,
  pinButtonTitle,
  hasActiveReactionPicker,
  hasActiveReactionDetails,
  selectedMessageReaction,
  activeReactionPlacement,
  activeReactionDetails,
  messageActionPlacements,
  isJoined,
  pinActionLoadingId,
  currentReactionOwnerKey,
  actionsRevealed,
  onToggleActions,
  onReactionPickerToggle,
  onPinMessage,
  onMessageReactionSelect,
  onReactionDetailsToggle,
  resolveReactionDetailsAlign,
  messageBubbleRef,
  t,
  tCommon,
}: UserMessageProps) => {
  const locale = useLocale();
  const onlyEmojis = isOnlyEmojis(message.message);
  const { gif } = message;
  const [reported, setReported] = useState(() => !!gif && reportedGifs.has(gif.slug));
  const handleReportGif =
    gif && !isOwn && !reported
      ? () => {
          reportGif(gif);
          reportedGifs.add(gif.slug);
          setReported(true);
        }
      : undefined;
  const reactionGroups = getMessageReactionGroups(message, currentReactionOwnerKey);
  const actionPlacement = messageActionPlacements[message.id] || "side";

  // Touch devices have no hover, so the react/pin bar is revealed by tapping the message.
  const showActions = actionsRevealed || hasActiveReactionPicker;
  const handleBubbleTap = isMobile
    ? (event: React.MouseEvent<HTMLDivElement>) => {
        if ((event.target as HTMLElement).closest("button, a")) return;
        onToggleActions(message.id);
      }
    : undefined;

  return (
    <div
      className={`relative flex items-start gap-3 group ${
        hasActiveReactionPicker || hasActiveReactionDetails ? "z-30" : "z-0"
      } ${isGroupedMessage ? "" : "mt-3.5"}`}
    >
      <div className="relative w-8 shrink-0">
        {!isGroupedMessage ? (
          <UserAvatar
            displayUserName={displayUserName}
            userProfile={message.userProfile}
            userColor={userColor}
          />
        ) : (
          <span className={chatMessageGutterTimestampClass}>
            {formatChatTime(message.timestamp, locale)}
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-0.5 items-start">
        {!isGroupedMessage && (
          <div className="flex items-baseline gap-[7px] min-w-0 w-full">
            <span
              className={`${chatMessageUserNameClass} ${userColor.text}`}
              title={displayUserName}
            >
              {displayUserName}
            </span>
            <span className={chatMessageHeaderTimestampClass}>
              {formatChatTime(message.timestamp, locale)}
            </span>
          </div>
        )}

        {onlyEmojis ? (
          <div
            ref={messageBubbleRef}
            onClick={handleBubbleTap}
            className="relative isolate group/message inline-flex max-w-full flex-col"
          >
            <MessageBubbleActions
              message={message}
              actionPlacement={actionPlacement}
              showPinAction={showPinAction}
              canPinMessage={canPinMessage}
              isPinnedMessage={isPinnedMessage}
              pinButtonTitle={pinButtonTitle}
              isJoined={isJoined}
              pinActionLoadingId={pinActionLoadingId}
              revealed={showActions}
              onReactionPickerToggle={onReactionPickerToggle}
              onPinMessage={onPinMessage}
              t={t}
            />
            {hasActiveReactionPicker && (
              <MessageReactionPicker
                placement={activeReactionPlacement}
                selectedEmoji={selectedMessageReaction}
                onSelect={(emoji) => onMessageReactionSelect(message.id, emoji)}
              />
            )}

            <div className="relative z-0 inline-block">
              <p className="relative text-3xl leading-tight">
                {message.message}
              </p>
            </div>
            <MessageReactionChips
              message={message}
              reactionGroups={reactionGroups}
              activeReactionDetails={activeReactionDetails}
              currentReactionOwnerKey={currentReactionOwnerKey}
              onReactionDetailsToggle={onReactionDetailsToggle}
              resolveReactionDetailsAlign={resolveReactionDetailsAlign}
              t={t}
              tCommon={tCommon}
            />
          </div>
        ) : (
          <div
            ref={messageBubbleRef}
            onClick={handleBubbleTap}
            className="relative isolate group/message inline-flex max-w-full flex-col"
          >
            <MessageBubbleActions
              message={message}
              actionPlacement={actionPlacement}
              showPinAction={showPinAction}
              canPinMessage={canPinMessage}
              isPinnedMessage={isPinnedMessage}
              pinButtonTitle={pinButtonTitle}
              isJoined={isJoined}
              pinActionLoadingId={pinActionLoadingId}
              revealed={showActions}
              onReactionPickerToggle={onReactionPickerToggle}
              onPinMessage={onPinMessage}
              onReportGif={handleReportGif}
              t={t}
            />
            {hasActiveReactionPicker && (
              <MessageReactionPicker
                placement={activeReactionPlacement}
                selectedEmoji={selectedMessageReaction}
                onSelect={(emoji) => onMessageReactionSelect(message.id, emoji)}
              />
            )}

            {gif && !reported ? (
              <div className="pt-1">
                <GifImage gif={gif} />
              </div>
            ) : (
              <p dir="auto" className={gif ? "text-sm text-white/60" : chatMessageTextClass}>
                {gif ? t("gifs.reported") : message.message}
              </p>
            )}
            <MessageReactionChips
              message={message}
              reactionGroups={reactionGroups}
              activeReactionDetails={activeReactionDetails}
              currentReactionOwnerKey={currentReactionOwnerKey}
              onReactionDetailsToggle={onReactionDetailsToggle}
              resolveReactionDetailsAlign={resolveReactionDetailsAlign}
              t={t}
              tCommon={tCommon}
            />
          </div>
        )}
      </div>
    </div>
  );
};

// Made with Bob
