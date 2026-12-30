/**
 * When the pages around the room (Home, Games, Our space, Profile…) have the side menu, and when they
 * have the phone's bars at the top and bottom. A touch tablet held upright gets the phone's: the menu
 * would take a third of its width. Same idea as ROOM_WIDE_QUERY and ROOM_PHONE_QUERY for the room.
 */
export const PAGE_WIDE_QUERY =
  "(min-width: 1101px), (min-width: 761px) and (orientation: landscape), (min-width: 761px) and (pointer: fine)";
export const PAGE_PHONE_QUERY =
  "(max-width: 760.98px), (max-width: 1100px) and (orientation: portrait) and (pointer: coarse)";
