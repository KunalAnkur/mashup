// Use string paths for static assets in Next.js public directory
const logo = '/assets/logo-512.png';
const logo192 = "/assets/logo-192.png";
const visualizerLogo = '/assets/logo-visualizer1.svg';
const defaultAvatar =
  "https://png.pngtree.com/png-vector/20231019/ourmid/pngtree-user-profile-avatar-png-image_10211471.png";

// Art behind the sidebar's promo card. On the CDN rather than in public/ so it can be
// swapped without a deploy — the same reason arcade keeps its game covers there.
const sidebarIllustration = "https://asset.movmash.com/platform/img/sidebar_illus.png";

// Art at the top of the home rail's join-by-code card. On the CDN for the same reason as
// the sidebar illustration above — swapping the picture should not need a deploy.
const joinRoomIllustration = "https://asset.movmash.com/platform/img/join_room_card.webp";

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

export type { AvatarKey };
export {
  AVATARS,
  ourSpaceArt,
  screenShareArt,
  fileShareArt,
  linkShareArt,
  roomArt,
  roomWindowArt,
  avatarUrl,
  ourSpacePhotoUploads,
  logo,
  logo192,
  defaultAvatar,
  visualizerLogo,
  sidebarIllustration,
  joinRoomIllustration,
};
