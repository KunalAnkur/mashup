/**
 * Games registered in arcade that costume should not list yet.
 *
 * This is the one place costume names a game, and it only ever subtracts. The proper
 * home for "not listed" is the game's manifest in arcade; once the catalog can express
 * that, this file goes. Hidden games still work by direct link (e.g. `/games/nes`).
 */
const HIDDEN_GAME_IDS: ReadonlySet<string> = new Set(["nes"]);

/** Try-outs: listed on the dev site and on localhost, never on the live site. */
const TRY_OUT_GAME_IDS: ReadonlySet<string> = new Set(["home-sweet-tank"]);

/** Anything not known to be a test backend counts as live, so a mistake hides the game. */
const onTestBackend = /^https?:\/\/(dev-guardian\.movmash\.com|localhost)([:/]|$)/.test(
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
);

export function isListedGame(gameId: string): boolean {
  if (TRY_OUT_GAME_IDS.has(gameId)) return onTestBackend;
  return !HIDDEN_GAME_IDS.has(gameId);
}
