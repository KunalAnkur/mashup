import type { ReactNode } from "react";

interface EmptyStateProps {
  message: string;
  /** Something to do about it, right under the text. */
  children?: ReactNode;
}

export const EmptyState = ({ message, children }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-2">
      <div className="text-3xl md:text-4xl opacity-30">💬</div>
      <p className="text-white/45 text-xs md:text-sm text-center px-4">
        {message}
      </p>
      {children}
    </div>
  );
};
