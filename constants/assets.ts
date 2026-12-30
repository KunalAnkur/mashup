// Use string paths for static assets in Next.js public directory
const logo = '/assets/logo-512.png';
const logo192 = "/assets/logo-192.png";
const visualizerLogo = '/assets/logo-visualizer1.svg';
const defaultAvatar =
  "https://png.pngtree.com/png-vector/20231019/ourmid/pngtree-user-profile-avatar-png-image_10211471.png";

// Our space paintings (hero, movie-night ticket, next visit, memory). On the CDN like the art
// above; NEXT_PUBLIC_OUR_SPACE_ART_BASE can point a local build at a folder of the same files.
const ourSpaceArtBase =
  process.env.NEXT_PUBLIC_OUR_SPACE_ART_BASE || "https://asset.movmash.com/our-space";
const ourSpaceArt = {
  hero: `${ourSpaceArtBase}/hero.webp`,
  ticket: `${ourSpaceArtBase}/ticket.webp`,
  visit: `${ourSpaceArtBase}/visit.webp`,
  memory: `${ourSpaceArtBase}/memory.webp`,
  cinema: `${ourSpaceArtBase}/cinema.webp`,
  couch: `${ourSpaceArtBase}/couch.webp`,
};

/**
 * The paintings a couple can put at the top of Our space, in picker order. Same keys as guardian's
 * utils/cover.ts. The first one is what everyone has until they pick. Browsers keep the files for
 * a year: a new painting needs a new key.
 */
const COVERS = [
  "homes",
  "glow",
  "dusk",
  "watercolour",
  "thread",
  "world",
  "planet",
  "hills",
  "clouds",
  "blossom",
  "lanterns",
  "rooftop",
  "cinema",
  "horizon",
] as const;
type CoverKey = (typeof COVERS)[number];
const coverArt = (key: CoverKey) => ({
  wide: `${ourSpaceArtBase}/covers/${key}.webp`,
  phone: `${ourSpaceArtBase}/covers/${key}-phone.webp`,
  small: `${ourSpaceArtBase}/covers/${key}-small.webp`,
});
/** What to show for a saved name: the default for none, or for one this build doesn't know. */
const coverFor = (saved: string | null | undefined): CoverKey => COVERS.find((key) => key === saved) ?? COVERS[0];

/** The drawn profile pictures, in picker order. Same keys as guardian's utils/avatar.ts. */
const AVATARS = ["w1", "m1", "w2", "m2", "w3", "m3", "w4", "m4", "w5", "m5"] as const;
type AvatarKey = (typeof AVATARS)[number];
const avatarUrl = (key: AvatarKey) => `${ourSpaceArtBase}/avatars/${key}.webp`;

/** People's own photos (profile and memories). Off for launch: needs guardian's photo bucket keys. */
const ourSpacePhotoUploads = process.env.NEXT_PUBLIC_OUR_SPACE_PHOTO_UPLOADS === "true";

/**
 * Pictures on the three "watch together" pages. On the CDN like the art above. Browsers keep
 * them for a year: upload a new picture under a new name and change it here.
 */
const watchTogetherArtBase = "https://asset.movmash.com/watch-together";

/** /stream/screen: one film (a lighthouse) from "open it" to "watch together". */
const screenShareArt = {
  film: `${watchTogetherArtBase}/screen-share/film.webp`,
  open: `${watchTogetherArtBase}/screen-share/open.webp`,
  together: `${watchTogetherArtBase}/screen-share/together.webp`,
  phone: `${watchTogetherArtBase}/screen-share/phone.webp`,
};

/** /stream: the same film, on this computer or phone and then in two homes. */
const fileShareArt = {
  home: `${watchTogetherArtBase}/file-share/home.webp`,
  phone: `${watchTogetherArtBase}/file-share/phone.webp`,
  together: `${watchTogetherArtBase}/file-share/together.webp`,
};

/** /sync: copying a link on a phone, then the same video in two homes. */
const linkShareArt = {
  phone: `${watchTogetherArtBase}/link-share/phone.webp`,
  you: `${watchTogetherArtBase}/link-share/you.webp`,
  them: `${watchTogetherArtBase}/link-share/them.webp`,
};

/**
 * Home: the way into Our space, the window for joining with a code, the side menu's card (also the
 * login window's picture), the login page, the email window.
 * Browsers keep the files for a year: a changed picture needs a new name.
 */
const homeArt = {
  twoHomes: "https://asset.movmash.com/home/two-homes.webp",
  join: "https://asset.movmash.com/home/join.webp",
  sidebar: "https://asset.movmash.com/home/together.webp",
  /** Behind the login page. */
  town: "https://asset.movmash.com/home/town.webp",
  mailbox: "https://asset.movmash.com/home/mailbox.webp",
};

/**
 * What chat apps show when a link is shared, 1200×630. JPEG: some of them can't read WebP. A room's
 * picture carries the host's name, so it is drawn: app/room/[roomId]/picture/route.tsx.
 * Chat apps keep these for long: a changed picture needs a new name.
 */
const linkPreviewArt = {
  home: "https://asset.movmash.com/link-previews/home.jpg",
  games: "https://asset.movmash.com/link-previews/games.jpg",
  ourSpace: "https://asset.movmash.com/link-previews/our-space.jpg",
};

/** The room with nothing to show (computers). See-through, on the dark page. */
const roomArt = {
  seats: "/assets/room/seats.webp",
  projector: "/assets/room/projector.webp",
  reel: "/assets/room/reel.webp",
  curtain: "/assets/room/curtain.webp",
  popcorn: "/assets/room/popcorn.webp",
  tickets: "/assets/room/tickets.webp",
  moon: "/assets/room/moon.webp",
  plug: "/assets/room/plug.webp",
  door: "/assets/room/door.webp",
};

/** The pictures in the room's small windows (PictureModal). */
const roomWindowArt = {
  invite: "/assets/room/windows/invite.webp",
  leave: "/assets/room/windows/leave.webp",
  together: "/assets/room/windows/together.webp",
  door: "/assets/room/windows/door.webp",
  sofa: "/assets/room/windows/sofa.webp",
  curtain: "/assets/room/windows/curtain.webp",
  call: "/assets/room/windows/call.webp",
  games: "/assets/room/windows/games.webp",
  hourglass: "/assets/room/windows/hourglass.webp",
};

export type { AvatarKey, CoverKey };
export {
  AVATARS,
  COVERS,
  coverArt,
  coverFor,
  ourSpaceArt,
  screenShareArt,
  fileShareArt,
  linkShareArt,
  roomArt,
  homeArt,
  linkPreviewArt,
  roomWindowArt,
  avatarUrl,
  ourSpacePhotoUploads,
  logo,
  logo192,
  defaultAvatar,
  visualizerLogo,
};
