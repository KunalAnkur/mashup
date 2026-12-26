import { notFound } from "next/navigation";
import { ourSpaceEnabled } from "@/constants/common";
import InvitePage from "@/components/OurSpace/InvitePage";

/**
 * The Our space invite link: /link#<token>. Like /our-space, next.config.ts rewrites it away
 * while Our space is off; the check below is the second guard.
 */
export default function LinkPage() {
  if (!ourSpaceEnabled) notFound();
  return <InvitePage />;
}
