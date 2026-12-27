import { ReactionType } from "@/types/chatTypes";
import AnimatedReaction from "../AnimatedReaction";
import ReactionPicker from "../ReactionPicker";

interface ReactionBarProps {
  showReactions: boolean;
  pinnedReactions: ReactionType[];
  animatingReaction: ReactionType | null;
  isJoined: boolean;
  onReactionClick: (emoji: ReactionType) => void;
  onReactionsChange: (newReactions: ReactionType[]) => void;
}

export const ReactionBar = ({
  showReactions,
  pinnedReactions,
  animatingReaction,
  isJoined,
  onReactionClick,
  onReactionsChange,
}: ReactionBarProps) => {
  return (
    <div
      className={`transition-all duration-300 ease-in-out ${showReactions ? "max-h-12 opacity-100" : "invisible max-h-0 opacity-0"}`}
    >
      {/* Closer together in the narrow panel, never spread over a wide one. */}
      <div className="flex h-12 items-center justify-center gap-[clamp(2px,calc((100%_-_224px)_/_8),12px)] pb-2.5">
        {pinnedReactions.map((emoji) => (
          <AnimatedReaction
            key={emoji}
            emoji={emoji}
            isAnimating={animatingReaction === emoji}
            disabled={!isJoined}
            onClick={() => onReactionClick(emoji)}
          />
        ))}
        <ReactionPicker
          pinnedReactions={pinnedReactions}
          onReactionsChange={onReactionsChange}
        />
      </div>
    </div>
  );
};
