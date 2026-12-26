import type { ReactNode } from "react";
import { LuCheck, LuPlus } from "react-icons/lu";
import OurSpaceAvatar from "@/components/OurSpace/OurSpaceAvatar";

type Face = { key: string; name: string; photo?: string | null };

/** Who is here: the faces, or mine and an empty seat while I am alone. */
export const ChatSeats = ({ faces, onInvite, invited = false, inviteLabel }: { faces: Face[]; onInvite?: () => void; invited?: boolean; inviteLabel: string }) => (
  <div className="pointer-events-auto flex items-center">
    {faces.map((face, index) => (
      <span key={face.key} className={`relative rounded-full shadow-[0_0_0_3px_#131217] ${index > 0 ? "-ms-3" : ""}`} style={{ zIndex: 5 - index }}>
        <OurSpaceAvatar name={face.name} photoUrl={face.photo} size={56} />
      </span>
    ))}
    {onInvite && (
      <button
        type="button"
        onClick={onInvite}
        aria-label={inviteLabel}
        title={inviteLabel}
        className="-ms-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-white/30 text-white/55 transition-colors duration-150 hover:border-white/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70"
      >
        {invited ? <LuCheck size={20} className="text-emerald-300" /> : <LuPlus size={20} />}
      </button>
    )}
  </div>
);

interface EmptyStateProps {
  message: string;
  seats: ReactNode;
  /** Something to do about it, instead of the text. */
  action?: ReactNode;
}

export const EmptyState = ({ message, seats, action }: EmptyStateProps) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-4">
    {seats}
    <p className={action ? "sr-only" : "px-4 text-center text-sm text-white/60"}>{message}</p>
    {action}
  </div>
);
