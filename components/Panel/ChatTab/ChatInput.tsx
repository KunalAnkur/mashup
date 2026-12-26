import { LuArrowUp, LuSmile } from "react-icons/lu";
import { MdCelebration, MdOutlineCelebration } from "react-icons/md";
import { isMobile } from "react-device-detect";
import { Input } from "@/components/UI";
import { movmashThemeGradientClass } from "@/components/UI/classTokens";
import { chatComposerClass, chatComposerIconButtonClass, chatInputFieldBaseClass } from "./styles";

interface ChatInputProps {
  messageInput: string;
  showEmojis: boolean;
  /** Without it there is no GIF button. */
  onToggleGifs?: () => void;
  showGifs: boolean;
  showReactions: boolean;
  isJoined: boolean;
  isLoading: boolean;
  inputRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement>;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onSendMessage: () => void;
  onToggleEmojis: () => void;
  onToggleReactions: () => void;
  onTextareaInput: (e: React.FormEvent<HTMLTextAreaElement>) => void;
  t: (key: string) => string;
}

export const ChatInput = ({
  messageInput,
  showEmojis,
  showGifs,
  onToggleGifs,
  showReactions,
  isJoined,
  isLoading,
  inputRef,
  onInputChange,
  onKeyDown,
  onSendMessage,
  onToggleEmojis,
  onToggleReactions,
  onTextareaInput,
  t,
}: ChatInputProps) => {
  return (
    <div className={chatComposerClass}>
      {isMobile ? (
        <Input
          variant="raw"
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="text"
          data-chat-input
          placeholder={isJoined ? t("placeholder") : t("connecting")}
          aria-label={t("sendMessage")}
          value={messageInput}
          onChange={onInputChange}
          onKeyDown={onKeyDown}
          disabled={!isJoined || isLoading}
          enterKeyHint="send"
          className={chatInputFieldBaseClass}
        />
      ) : (
        <textarea
          data-chat-input
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          placeholder={isJoined ? t("placeholder") : t("connecting")}
          aria-label={t("sendMessage")}
          value={messageInput}
          onChange={onInputChange}
          onKeyDown={onKeyDown}
          disabled={!isJoined || isLoading}
          rows={1}
          className={`${chatInputFieldBaseClass} resize-none overflow-y-auto max-h-[240px] break-words`}
          style={{
            minHeight: "20px",
            maxHeight: "240px",
          }}
          onInput={onTextareaInput}
        />
      )}

      {/* Reaction Toggle Button - Show only when input is empty */}
      {!messageInput.trim() && (
        <button
          onClick={onToggleReactions}
          className={`${chatComposerIconButtonClass} ${showReactions
            ? "text-pink-300 hover:text-pink-200"
            : "text-white/60 hover:text-white/90"
            }`}
          title={showReactions ? t("hideReactions") : t("showReactions")}
          aria-label={showReactions ? t("hideReactions") : t("showReactions")}
          aria-pressed={showReactions}
        >
          {showReactions ? (
            <MdOutlineCelebration size={20} />
          ) : (
            <MdCelebration size={20} />
          )}
        </button>
      )}

      {onToggleGifs && !messageInput.trim() && (
        <button
          type="button"
          data-gif-button
          onClick={onToggleGifs}
          disabled={!isJoined}
          aria-label="GIF"
          aria-expanded={showGifs}
          className="group/gif flex h-[38px] w-9 shrink-0 items-center justify-center focus-visible:outline-none disabled:opacity-50"
        >
          <span
            className={`rounded-md px-[5px] text-[10.5px] font-bold leading-[18px] ring-[1.5px] ring-inset transition-colors group-focus-visible/gif:ring-pink-300 ${
              showGifs ? "bg-white text-zinc-950 ring-white" : "text-white/70 ring-white/50 group-hover/gif:text-white group-hover/gif:ring-white/80"
            }`}
          >
            GIF
          </span>
        </button>
      )}

      <button
        data-emoji-button
        onClick={onToggleEmojis}
        aria-label={t("emoji")}
        className={`${chatComposerIconButtonClass} ${showEmojis
          ? "text-white"
          : "text-white/60 hover:text-white/90"
          }`}
      >
        <LuSmile size={21} />
      </button>

      {/* Send Button - Show only when input has text */}
      {messageInput.trim() && (
        <button
          onClick={onSendMessage}
          disabled={!isJoined || isLoading}
          aria-label={t("send")}
          className={`ms-1 flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70 disabled:cursor-not-allowed disabled:opacity-50 ${movmashThemeGradientClass}`}
        >
          <LuArrowUp size={19} />
        </button>
      )}
    </div>
  );
};

// Made with Bob
