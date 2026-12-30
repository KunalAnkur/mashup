/** What a shared room link says about whose room it is: the title under the picture, and the picture. */

const MAX_IN_TITLE = 24;
const MAX_IN_PICTURE = 16;

// By what a reader counts as one letter, so an accent or an emoji is never cut in half.
const letters = (text: string) => Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment);

const shorten = (name: string, max: number) => {
  const all = letters(name);
  return all.length <= max ? name : `${all.slice(0, max - 1).join("")}…`;
};

/**
 * The host's first name, or their username if they gave no name. Null when guardian doesn't know the
 * room or can't answer: the preview then speaks for the room without a name.
 *
 * The chat app is waiting for this page to draw its preview, so a slow answer counts as none.
 */
export async function getRoomHostName(roomId: string): Promise<string | null> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBase) return null;

  try {
    // Needs no sign-in. The title and the picture both ask, and share one answer.
    const response = await fetch(`${apiBase}/api/v1/room/public-room-info/${encodeURIComponent(roomId)}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const host = (await response.json())?.data?.host;
    const name = [host?.name, host?.username].find((value) => typeof value === "string" && value.trim());
    return name ? name.trim().split(/\s+/)[0] : null;
  } catch {
    return null;
  }
}

export const nameInTitle = (name: string) => shorten(name, MAX_IN_TITLE);

/**
 * The name as the picture can draw it, or null if it can't: the font has Latin and Cyrillic letters,
 * and the renderer can't join Arabic or Hindi ones. The title still shows those names, in the chat
 * app's own font.
 */
export function nameInPicture(name: string): string | null {
  const composed = name.normalize("NFC");
  return /^[\p{Script=Latin}\p{Script=Cyrillic}\d'’._-]+$/u.test(composed) ? shorten(composed, MAX_IN_PICTURE) : null;
}
