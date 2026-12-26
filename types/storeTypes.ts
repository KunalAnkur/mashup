/**
 * User type definition
 * Represents a user in the application
 */
export type User = {
  /** Unique user identifier */
  id: string;
  /** User's display name */
  name: string;
  /** User's email address */
  email?: string;
  /** The picture everyone sees: the picked avatar, otherwise the Google photo */
  profile?: string;
  /** One of our drawn avatars (constants/assets.ts); null = the Google photo */
  avatarKey?: string | null;
  /** Always Google's, offered next to the avatars. Missing until the next sign-in or token check */
  googlePhoto?: string | null;
  /** User's username */
  username?: string;
  /** Session identifier */
  sessionId?: string;
  isEmailVerified: boolean;
  isGuestUser: boolean;
  marketingEmailsOptIn?: boolean | null;
};
/** Metadata for a URL in the playlist */
export interface UrlMetadata {
  title?: string;
  description?: string;
  thumbnail?: string | null;
  author?: string;
}

// export interface RoomState {
//   haveRoom: boolean;
//   loading: boolean;
//   type: "stream" | "sync";
//   source: "file" | "url" | "stream"; // "file" for file upload, "stream" for screen sharing, "url" for sync
//   roomId: string | null;
//   urls: string[];
//   files: string[];
//   host: boolean;
//   settings: RoomSetting;
//   selectedFileIndex: number;
//   refer: boolean;
//   focused: boolean;
//   /** Cached metadata for URLs (keyed by URL string) */
//   urlMetadataCache: Record<string, UrlMetadata>;
// }

export interface RoomState {
  haveRoom: boolean;
  playlist: Playlist[];
  loading: boolean;
  focused: boolean;
  roomId: string | null;
  host: boolean;
  // selectedIndex: number;
  refer: boolean;
  settings: RoomSetting;
  hostPlayback: {
    playing: boolean;
  };
  dailyUsage: {
    remainingMinutes: number;
    limit: number;
  } | null;
  /** One-shot guard for the low-minutes upgrade nudge, so the per-minute countdown does not
   *  re-fire it every tick. Lives here rather than in a component ref because the panel can
   *  unmount (mobile bottom sheet, tab switches) and a ref would reset with it. */
  watchLimitNudgeShown: boolean;
}

export interface Product {
  id: string;
  name: string;
  price: string;
  images: string[];
  category: string;
  badge: string;
  rating: string;
  meta: string;
  href: string;
  surface: string;
  glow: string;
}

export interface ProductState {
  items: Product[];
  loading: boolean;
  error: string | null;
}

export type Playlist = {
  id: string;
  /**
   * What kind of room this content makes. "activity" is a game rather than media —
   * a platform-level concept (what is on the main surface), not a game-level one, so
   * adding a game never touches this union.
   */
  type: "stream" | "sync" | "activity";
  source: "file" | "url" | "screen" | "game";
  onlyAudio: boolean;
  link: string;
  selected: boolean;
  metadata: UrlMetadata;
}

/** The sections of the room's "Change content" window. */
export type RoomContentSection = "youtube" | "link" | "file" | "screen" | "game";

export type RoomSetting = {
  upgradeSubscriptionModal: boolean;
  upgradeSubscriptionMessage?: string;
  upgradeSubscriptionContext?: "room_full" | "watch_time_session" | "games";
  panelCollapsed: boolean;
  /**
   * The in-room content picker. In the store rather than in a component because two
   * places open it — the button over the player and the one in the panel's room-actions
   * card — and the modal itself is mounted once, by the room page.
   */
  contentModal: boolean;
  /** Where the "Change content" window opens; YouTube when left out. */
  contentSection?: RoomContentSection;
  bottomSheet: boolean;
  playerActive: boolean;
  isPlaybackBlocked: boolean;
  playbackBlockedInfo?: {
    remainingMinutes: number;
    limit: number;
    planName: string;
  };
};

/**
 * Authentication state interface
 * Manages the authentication state of the application
 */
export interface AuthState {
  /** Current authenticated user, null if not authenticated */
  user: User | null;
  /** JWT authentication token */
  token: string | null;
  /** Whether the user is currently authenticated */
  isAuthenticated: boolean;
  /** Loading state for async authentication operations */
  loading: boolean;
  /** Error message if authentication fails */
  error: string | null;
}

export enum OnboardStep {
  SELECT_SOURCE = "select_source",
  SOURCE_INFO = "source_info",
  URL_SELECTION = "url_selection",
  FILE_SELECTION = "file_selection",
  AUTH_STEP = "auth_step",
}
export enum OnboardStatus {
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
}

export interface OnboardState {
  step: OnboardStep;
  status: OnboardStatus;
  info: OnboardSourceInfo | null;
  loading: boolean;
}

export interface OnboardSourceInfo {
    selection: "url" | "file";
    value: string;
}


export interface Chat {
  message: string,
  type: 'text',
  sendBy: User
}
export interface PanelState {
  chats: Chat[],
  people: User[],
  loading: boolean
}
