import { Caveat } from "next/font/google";

/**
 * The handwriting face for polaroid captions, on top of the app font. Loaded only by the pages
 * that use it (Our space and the invite page). Arabic has no glyphs in it, so it falls back to
 * the system font.
 */
export const ourSpaceHand = Caveat({
  subsets: ["latin", "latin-ext"],
  weight: "600",
  variable: "--os-hand",
  display: "swap",
});

/** Put on the outermost element of a page that uses the handwriting face. */
export const ourSpaceFontVars = ourSpaceHand.variable;
