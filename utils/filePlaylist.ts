import type { Playlist } from "@/types/storeTypes";
import type { ExtendedFile } from "./filePersistence";

/** The playlist entry for a film streamed from this device. The id is what finds the file again. */
export const filePlaylistItem = (
  file: { id: string; name: string; onlyAudio: boolean },
  { selected, thumbnail = null }: { selected: boolean; thumbnail?: string | null }
) =>
  ({
    id: file.id,
    type: "stream",
    source: "file",
    link: file.name,
    selected,
    onlyAudio: file.onlyAudio,
    metadata: { title: file.name, description: file.name, thumbnail, author: file.name },
  }) as Playlist;

const MEDIA_EXTENSIONS =
  /\.(mp4|mkv|webm|avi|mov|mpeg|mpg|3gp|wmv|flv|m3u8|ogv|m4v|mp3|wav|ogg|aac|m4a|flac|opus|wma)$/i;

export const isMediaFile = (file: File) => /^(video|audio)\//.test(file.type) || MEDIA_EXTENSIONS.test(file.name);

/** For browsers that only hand over the file itself. These are forgotten on refresh. */
export const toExtendedFile = (file: File) =>
  ({ id: crypto.randomUUID(), selected: false, onlyAudio: file.type.startsWith("audio/"), file }) as ExtendedFile;

/** What a playlist entry is called on screen: the name the host gave it, else its own. */
export const contentName = (item: Playlist) => {
  const title = item.metadata?.title || item.link;
  return item.source === "file" && title === item.link ? filmName(title) : title;
};

/** "The Quiet Coast.mp4" → "The Quiet Coast" */
export const filmName = (fileName: string) => fileName.replace(/\.[a-z0-9]{2,4}$/i, "") || fileName;
