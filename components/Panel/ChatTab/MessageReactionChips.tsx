import { ChatMessage, ReactionType } from "@/types/chatTypes";
import MessageReactionDetails from "../MessageReactionDetails";
import { ActiveReactionDetails } from "./types";
import { chatMessageReactionGroupsClass } from "./styles";
import { getReactionOwnerKey } from "./utils";

interface MessageReactionChipsProps {
  message: ChatMessage;
  reactionGroups: Array<{
    emoji: ReactionType;
    count: number;
    reactedByCurrentUser: boolean;
    reactors: string[];
    latestReactedAt: number;
  }>;
  activeReactionDetails: ActiveReactionDetails;
  currentReactionOwnerKey: string;
  onReactionDetailsToggle: (
    messageId: string,
    emoji: ReactionType,
    popupAlign: "start" | "end"
  ) => void;
  resolveReactionDetailsAlign: (triggerRect: DOMRect) => "start" | "end";
  t: (key: string) => string;
  tCommon: (key: string) => string;
}

export const MessageReactionChips = ({
  message,
  reactionGroups,
  activeReactionDetails,
  currentReactionOwnerKey,
  onReactionDetailsToggle,
  resolveReactionDetailsAlign,
  t,
  tCommon,
}: MessageReactionChipsProps) => {
  if (!reactionGroups.length) return null;
  
  const isDetailsOpen = activeReactionDetails?.messageId === message.id;

  return (
    <div
      className={`relative mt-1.5 flex max-w-full self-start ${
        isDetailsOpen ? "z-40" : "z-10"
      }`}
    >
      <div className={chatMessageReactionGroupsClass}>
        {reactionGroups.map((group) => (
          <div
            key={`${message.id}-${group.emoji}`}
            className="relative inline-flex"
          >
            <button
              type="button"
              onClick={(event) =>
                onReactionDetailsToggle(
                  message.id,
                  group.emoji,
                  resolveReactionDetailsAlign(
                    event.currentTarget.getBoundingClientRect()
                  )
                )
              }
              className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1 rounded-full px-1 py-0.5 text-xs transition-colors duration-150 ${
                group.reactedByCurrentUser
                  ? "font-semibold text-white"
                  : "font-medium text-white/80 hover:text-white"
              }`}
              title={t("viewMessageReactions")}
            >
              <span className="leading-none">{group.emoji}</span>
              <span>{group.count}</span>
            </button>
            {isDetailsOpen && activeReactionDetails?.emoji === group.emoji && (
              <MessageReactionDetails
                align={activeReactionDetails.popupAlign}
                reactions={message.reactions || []}
                focusedEmoji={activeReactionDetails.emoji}
                currentUserOwnerKey={currentReactionOwnerKey}
                getReactionOwnerKey={getReactionOwnerKey}
                currentUserLabel={tCommon("you")}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Made with Bob
