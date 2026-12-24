import { Caveat, Fraunces } from "next/font/google";

/**
 * The two faces the Our space design uses on top of the app font: a serif for titles and a
 * handwriting face for polaroid captions. Loaded only by the pages that use them (Our space and
 * the invite page). Arabic has no glyphs in either, so it falls back to the system font.
 */
export const ourSpaceSerif = Fraunces({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  variable: "--os-serif",
  display: "swap",
});

export const ourSpaceHand = Caveat({
  subsets: ["latin", "latin-ext"],
  weight: "600",
  variable: "--os-hand",
  display: "swap",
});

/** Put on the outermost element of a page that uses the Our space fonts. */
export const ourSpaceFontVars = `${ourSpaceSerif.variable} ${ourSpaceHand.variable}`;
