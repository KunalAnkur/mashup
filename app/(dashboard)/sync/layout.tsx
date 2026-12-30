import type { Metadata } from "next";
import * as constants from "@/constants";
import BreadcrumbSchema from "@/components/SEO/BreadcrumbSchema";

const baseUrl = constants.seo.SITE_URL;

export const metadata: Metadata = {
  title: "Watch a Link Together",
  description: "Watch videos together from YouTube, Vimeo, Twitch, Dailymotion, and more. Paste a link and sync playback with friends in real-time.",
  keywords: constants.seo.syncKeywords.join(", "),
  openGraph: {
    title: "Watch a Link Together - Movmash",
    description: "Watch videos together from YouTube, Vimeo, Twitch, Dailymotion, and more. Paste a link and sync playback with friends.",
    url: `${baseUrl}/sync`,
    type: "website",
    images: [
      {
        url: constants.assets.linkPreviewArt.home,
        width: 1200,
        height: 630,
        alt: "Watch a Link Together - Movmash",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Watch a Link Together - Movmash",
    description: "Watch videos together from YouTube, Vimeo, Twitch, and more.",
    images: [constants.assets.linkPreviewArt.home],
  },
  alternates: {
    canonical: `${baseUrl}/sync`,
  },
};

export default function SyncLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: baseUrl },
          { name: "Watch a Link Together", url: `${baseUrl}/sync` },
        ]}
      />
      {children}
    </>
  );
}
