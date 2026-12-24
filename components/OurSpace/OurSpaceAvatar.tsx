"use client";

import { useState } from "react";

/** A round photo, or the first letter of the name when there is no photo or it fails to load. */
export default function OurSpaceAvatar({
  name,
  photoUrl,
  size,
  className = "",
}: {
  name: string;
  photoUrl: string | null | undefined;
  size: number;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const showPhoto = Boolean(photoUrl) && broken !== photoUrl;

  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-pink-500 to-fuchsia-700 ${className}`}
      style={{ width: size, height: size }}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl!}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setBroken(photoUrl!)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center font-bold text-white"
          style={{ fontSize: size * 0.4 }}
        >
          {(name.trim()[0] || "?").toUpperCase()}
        </span>
      )}
    </span>
  );
}
