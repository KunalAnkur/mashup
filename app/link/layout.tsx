import type { Metadata } from "next";
import * as constants from "@/constants";

const title = "Come to our space";
const description = "A little home for two. Tap to open your invite.";

// An invite for one person: never in search results, and no Referer to other sites.
export const metadata: Metadata = {
  title: "Movmash invite",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  // The same for every invite: nothing here says who sent it.
  openGraph: {
    title,
    description,
    siteName: constants.seo.BRAND_NAME,
    type: "website",
    images: [{ url: constants.assets.linkPreviewArt.ourSpace, width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: [constants.assets.linkPreviewArt.ourSpace] },
};

export default function LinkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
