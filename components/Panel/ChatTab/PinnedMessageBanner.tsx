import { useState } from "react";
import { LuPin, LuX } from "react-icons/lu";
import { ChatMessage } from "@/types/chatTypes";

interface PinnedMessageBannerProps {
  pinnedMessage: ChatMessage;
  isHost: boolean;
  pinActionLoadingId: string | null;
  onUnpin: () => void;
  t: (key: string) => string;
}

/** One line over the chat. A longer message opens with a click. */
export const PinnedMessageBanner = ({
  pinnedMessage,
  isHost,
  pinActionLoadingId,
  onUnpin,
  t,
}: PinnedMessageBannerProps) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId === pinnedMessage.id;

  return (
    <div className="flex shrink-0 items-start gap-1 text-[12.5px] leading-5 text-white/85">
      <button
        type="button"
        onClick={() => setOpenId(open ? null : pinnedMessage.id)}
        aria-expanded={open}
        title={`${t("pinnedMessage")}: ${pinnedMessage.userName}`}
        className="flex min-w-0 flex-1 items-start gap-2 rounded-md text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70"
      >
        <LuPin size={14} className="mt-[3px] shrink-0 text-pink-300" aria-hidden="true" />
        <span className="sr-only">{t("pinnedMessage")}</span>
        <span
          dir="auto"
          className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${open ? "max-h-40 overflow-y-auto whitespace-pre-wrap" : "truncate"}`}
        >
          {pinnedMessage.message}
        </span>
      </button>

      {isHost && (
        <button
          type="button"
          onClick={onUnpin}
          disabled={pinActionLoadingId === pinnedMessage.id}
          className="-my-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/50 transition-colors duration-200 hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          title={t("unpinMessage")}
          aria-label={t("unpinMessage")}
        >
          <LuX size={14} />
        </button>
      )}
    </div>
  );
};
