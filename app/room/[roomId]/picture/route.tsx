import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getRoomHostName, nameInPicture } from "@/lib/linkPreview/roomHost";

/**
 * The picture a chat app shows for a room link: a sofa with an empty place, and "Ankur saved you a
 * seat" on the big screen. Drawn when the link is shared; nothing is stored per room.
 *
 * The painting and the font are read from the app's own files, not the CDN: chat apps give up
 * quickly, and browsers never load either.
 *
 * A plain route on purpose, named in layout.tsx. As Next's `opengraph-image.tsx` it becomes part of
 * the room page, and `next dev` (16.0.8) then rebuilds that page forever until its memory is full.
 */
/** The free part of the painted screen. */
const SCREEN = { centerX: 600, centerY: 205, width: 610, height: 215 };
const FONT_SIZE = 98;
/** A name up to this long shares its line with "saved". */
const SHORT_NAME = 7;

const file = {
  painting: () => readFile(join(process.cwd(), "lib/linkPreview/seat.jpg")),
  font: () => readFile(join(process.cwd(), "lib/linkPreview/nunito-black.ttf")),
};

/** The words alone, drawn large on nothing and then shrunk to fit, so any name fits. */
async function drawWords(lines: string[]) {
  const drawn = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Nunito",
          fontSize: FONT_SIZE,
          lineHeight: 1.04,
          letterSpacing: "-0.02em",
          whiteSpace: "nowrap",
          color: "#3d0f27",
        }}
      >
        {lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
    ),
    { width: 2200, height: 320, fonts: [{ name: "Nunito", data: await file.font(), weight: 900 }] },
  );
  return sharp(Buffer.from(await drawn.arrayBuffer()))
    .trim()
    .resize({ width: SCREEN.width, height: SCREEN.height, fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true });
}

export async function GET(_request: Request, { params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  const hostName = await getRoomHostName(roomId);
  const name = (hostName && nameInPicture(hostName)) || "We";
  const words = await drawWords(
    name.length <= SHORT_NAME ? [`${name} saved`, "you a seat"] : [name, "saved you a seat"],
  );

  // JPEG, about 70 KB: as a PNG this painting is over half a megabyte, more than WhatsApp shows.
  const picture = await sharp(await file.painting())
    .composite([
      {
        input: words.data,
        left: Math.round(SCREEN.centerX - words.info.width / 2),
        top: Math.round(SCREEN.centerY - words.info.height / 2),
      },
    ])
    .jpeg({ quality: 88 })
    .toBuffer();

  return new Response(new Uint8Array(picture), {
    headers: {
      "Content-Type": "image/jpeg",
      // Without a name it may only be guardian having a bad minute: let the next share ask again.
      "Cache-Control": hostName ? "public, max-age=3600, s-maxage=86400" : "public, max-age=60",
    },
  });
}
