import type { Metadata } from "next";
import { headers } from "next/headers";
import * as constants from "@/constants";
import BreadcrumbSchema from "@/components/SEO/BreadcrumbSchema";
import { getRoomHostName, nameInTitle } from "@/lib/linkPreview/roomHost";
import RoomProviderWrapper from "./RoomProviderWrapper";

const baseUrl = constants.seo.SITE_URL;

/** The site this page was opened on, so a link from the dev site shows the dev site's picture. */
async function currentSite(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  return host ? `${requestHeaders.get("x-forwarded-proto") ?? "https"}://${host}` : baseUrl;
}

/** What a chat app shows when a room link is shared. The picture is picture/route.tsx. */
export async function generateMetadata({ params }: { params: Promise<{ roomId: string }> }): Promise<Metadata> {
  const { roomId } = await params;
  const hostName = await getRoomHostName(roomId);
  const title = hostName ? `${nameInTitle(hostName)} is waiting for you` : "Your room is waiting";
  const description = "Tap to join. No app, no sign-up.";
  const roomUrl = `${await currentSite()}/room/${roomId}`;
  const images = [
    {
      url: `${roomUrl}/picture`,
      width: 1200,
      height: 630,
      type: "image/jpeg",
      alt: "A sofa in front of a big screen, with one place still free",
    },
  ];

  return {
    // The browser tab, which the host sees too.
    title: hostName ? `${nameInTitle(hostName)}'s room` : "Watch together",
    description,
    keywords: constants.seo.roomKeywords.join(", "),
    openGraph: { title, description, url: roomUrl, siteName: constants.seo.BRAND_NAME, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
    alternates: {
      canonical: `${baseUrl}/room/${roomId}`,
    },
    robots: {
      index: false, // Room pages shouldn't be indexed (private rooms)
      follow: true,
    },
  };
}

export default async function RoomLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: baseUrl },
          { name: "Room", url: `${baseUrl}/room/${roomId}` },
        ]}
      />
      <RoomProviderWrapper>{children}</RoomProviderWrapper>
    </>
  );
}
