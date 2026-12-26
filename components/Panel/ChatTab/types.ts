import { ReactionType } from "@/types/chatTypes";

export type MessageReactionPlacement = "top" | "bottom";
/** "side" is right of the bubble, "side-left" left of it. */
export type MessageActionPlacement = "side" | "side-left" | "top";

export type ActiveReactionDetails = {
  messageId: string;
  emoji: ReactionType;
  popupAlign: "start" | "end";
} | null;

export type UserColor = {
  gradient: string;
  bg: string;
  text: string;
};

// Made with Bob
