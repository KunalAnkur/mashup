import type { Metadata } from "next";

// A private page for two people: never in search results.
export const metadata: Metadata = {
  title: "Our space",
  robots: { index: false, follow: false },
};

export default function OurSpaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
