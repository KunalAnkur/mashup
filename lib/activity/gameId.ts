import type { Playlist } from "@/types/storeTypes";

/** The game a room is playing; null when it is showing a film, or nothing. */
export function gameIdOf(playlist: Playlist[]): string | null {
  const games = playlist.filter((item) => item.type === "activity");
  return (games.find((item) => item.selected) ?? games[0])?.link ?? null;
}
