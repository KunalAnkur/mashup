import { useSelector } from "react-redux";
import { gameNeedsCapability } from "@movmash/arcade-client";
import { gameIdOf } from "@/lib/activity/gameId";
import type { RootState } from "@/lib/store";

/**
 * The host's daily free minutes, as far as this room is concerned.
 *
 * The server tells every room how many are left, and that they are gone. Only films and
 * games whose manifest asks for `meter-time` spend them, so in a room with any other game
 * there is nothing to count down and nothing to stop. The store keeps what the server said:
 * the moment the room goes back to a film, the limit holds again.
 *
 * Everything outside the film players must read the minutes from here, not from the store.
 */
export function useRoomMinutes() {
  const free = useSelector((state: RootState) => {
    const gameId = gameIdOf(state.room.playlist);
    return gameId !== null && !gameNeedsCapability(gameId, "meter-time");
  });
  const dailyUsage = useSelector((state: RootState) => state.room.dailyUsage);
  const isPlaybackBlocked = useSelector((state: RootState) => state.room.settings.isPlaybackBlocked);

  return {
    /** Null when this room does not spend minutes, or the plan has no limit. */
    dailyUsage: free ? null : dailyUsage,
    isPlaybackBlocked: !free && isPlaybackBlocked,
  };
}
