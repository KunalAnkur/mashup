// Shared CSS class strings for chat components.
// "Light": no bubbles, just a face, a name and the text. Room lines ("joined", "paused") start
// under the name too. Only the message box and what floats over a message have a surface.
export const chatMessageReactionGroupsClass =
  "inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-full bg-white/[0.08] px-1.5 py-[3px]";

// Visual only. Visibility (hover on desktop, tap-to-reveal on mobile) is composed in
// MessageBubbleActions so the bar isn't pinned on every message on touch devices.
export const chatMessageActionsBubbleClass =
  "flex items-center gap-1 rounded-full border border-white/[0.06] bg-zinc-900/90 p-1 backdrop-blur-md transition-opacity duration-150";

export const chatStatusBannerBaseClass =
  "relative px-3 md:px-4 py-2 md:py-2.5 bg-white/[0.04] rounded-lg md:rounded-xl overflow-hidden";

export const chatStatusBannerRowClass = "relative flex items-center gap-1.5 md:gap-2";

export const chatComposerIconButtonClass =
  "relative flex h-[38px] w-8 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/70";

export const chatMessageAvatarBaseClass =
  "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white";

export const chatMessageAvatarImageClass = "relative h-8 w-8 rounded-full object-cover";

export const chatMessageUserNameClass = "min-w-0 truncate text-[13.5px] font-semibold leading-5";

export const chatMessageTextClass =
  "text-[14.5px] leading-[1.55] text-[#ece8ee] break-words [overflow-wrap:anywhere] whitespace-pre-wrap";

// Faint timestamp sitting beside the username in a message header row.
export const chatMessageHeaderTimestampClass =
  "shrink-0 text-[11px] leading-none text-white/50 tabular-nums";

// Hover-only timestamp parked in the avatar gutter for grouped (headerless) messages.
export const chatMessageGutterTimestampClass =
  "pointer-events-none absolute -start-1 top-[5px] text-[9px] leading-none text-white/50 tabular-nums whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100";

export const chatSystemMessageTimestampClass =
  "shrink-0 text-[10px] text-white/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100";

export const chatInputFieldBaseClass =
  "my-[9px] h-5 min-w-0 flex-1 bg-transparent text-base leading-5 text-white/95 outline-none placeholder:text-white/55 disabled:cursor-not-allowed disabled:opacity-50 room:text-[15px]";

/** A quiet line of the room, under the names: "Maya joined", "Theo saved 0:48:12". 44 px = the face and its gap. */
export const chatNoteLineClass = "mt-1.5 flex max-w-full items-start gap-2 ps-11 text-xs leading-[18px] text-white/60";
export const chatNoteIconClass = "mt-[3px] shrink-0";
/** The message box. The reactions are over it, not in it. */
export const chatComposerClass =
  "flex min-h-12 items-end rounded-[24px] bg-white/[0.07] py-[5px] pe-[7px] ps-4 transition-colors duration-200 focus-within:bg-white/[0.1]";
