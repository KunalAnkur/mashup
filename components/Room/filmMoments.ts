import { store } from "@/lib/store";

/** What Player hands to the notes that lie over a film (FriendMoments). */
export type FilmControls = {
  playing: boolean;
  seconds: () => number;
  /** Stops for everyone. With `at` it first goes back to that second. */
  pause: (at?: number) => void;
  play: () => void;
};

// ---- What the next film should do once it has loaded ----
// A film change always loads paused, and in file rooms it brings a new Player, so "Play next",
// "Play now" and "Back to …" leave their wish here. It lapses, so a film that never loads cannot
// start a later one.
type FilmWish = { play: boolean; at?: number };
const WISH_MS = 20000;
let wish: (FilmWish & { until: number }) | null = null;

export function wantFilm(next: FilmWish) {
  wish = { ...next, until: Date.now() + WISH_MS };
}

/** Once, for the first film that is ready after the wish. */
export function takeFilmWish(): FilmWish | null {
  const taken = wish && Date.now() < wish.until ? wish : null;
  wish = null;
  return taken;
}

// ---- How far each film of this visit got (host only) ----
export type FilmPlace = { seconds: number; playing: boolean };
const places = new Map<string, FilmPlace>();

export const selectedFilmId = () => store.getState().room.playlist?.find((item) => item.selected)?.id ?? null;
export const filmPlace = (id: string) => places.get(id);
export const noteFilmPlace = (id: string, place: FilmPlace) => void places.set(id, place);
export const forgetFilmPlace = (id: string) => void places.delete(id);
