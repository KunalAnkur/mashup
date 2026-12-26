/**
 * When the room is the computer layout (film with a side column) and when it is the phone one (film on
 * top, chat below). A touch tablet held upright is wide enough for the first, but the film would be tiny.
 * Used by Tailwind (`room:`, `max-room:`) and by useIsDesktopRoom: the two must always agree.
 */
export const ROOM_WIDE_QUERY =
  "(min-width: 1101px), (min-width: 768px) and (orientation: landscape), (min-width: 768px) and (pointer: fine)";
export const ROOM_PHONE_QUERY =
  "(max-width: 767.98px), (max-width: 1100px) and (orientation: portrait) and (pointer: coarse)";
