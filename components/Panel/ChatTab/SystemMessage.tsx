import {
  LuArrowRight,
  LuLogOut,
  LuPlay,
  LuPause,
  LuRotateCw,
  LuChevronsRight,
  LuInfo,
} from "react-icons/lu";
import { ChatMessage } from "@/types/chatTypes";
import { useLocale } from "@/i18n/I18nProvider";
import { formatChatTime } from "@/utils/timeFormatter";
import { chatNoteIconClass, chatNoteLineClass, chatSystemMessageTimestampClass } from "./styles";
import { getSystemMessageKind } from "./systemMessageUtils";

interface SystemMessageProps {
  message: ChatMessage;
  displayName: string;
  displayMessage: string;
  isJoinLeaveMessage: boolean;
  isHostControlMessage: boolean;
  t: (key: string) => string;
}

const KIND_ICON = {
  join: LuArrowRight,
  leave: LuLogOut,
  play: LuPlay,
  pause: LuPause,
  resume: LuRotateCw,
  seek: LuChevronsRight,
  generic: LuInfo,
} as const;

export const SystemMessage = ({
  message,
  displayName,
  displayMessage,
  isJoinLeaveMessage,
  isHostControlMessage,
  t,
}: SystemMessageProps) => {
  const locale = useLocale();
  const kind = getSystemMessageKind(message);
  const Icon = KIND_ICON[kind];

  return (
    <div className={`group ${chatNoteLineClass}`}>
      <Icon
        size={12}
        className={`${chatNoteIconClass} rtl:rotate-180 ${kind === "join" ? "text-emerald-400" : ""}`}
        aria-hidden="true"
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {isJoinLeaveMessage
          ? `${displayName} ${t(kind === "join" ? "joined" : "left")}`
          : isHostControlMessage
            ? displayMessage
            : `${displayName} ${message.message}`}
      </span>
      <span className={chatSystemMessageTimestampClass}>
        {formatChatTime(message.timestamp, locale)}
      </span>
    </div>
  );
};
