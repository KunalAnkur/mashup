import { notFound } from "next/navigation";
import { ourSpaceEnabled } from "@/constants/common";
import OurSpaceHome from "@/components/OurSpace/OurSpaceHome";

/**
 * While Our space is off, next.config.ts rewrites this URL away, so it answers a real 404 and
 * this page never runs. The check below is only a second guard in case that rewrite goes.
 */
export default function OurSpacePage() {
  if (!ourSpaceEnabled) notFound();
  return <OurSpaceHome />;
}
