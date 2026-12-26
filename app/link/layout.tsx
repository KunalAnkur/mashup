import type { Metadata } from "next";

// An invite for one person: never in search results, and no Referer to other sites.
export const metadata: Metadata = {
  title: "Movmash invite",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function LinkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
