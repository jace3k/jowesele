import { GuestTimeline } from "@/components/plan/guest-timeline";
import { pl } from "@/content/pl";
import { requireInfoAccess } from "@/lib/guest-access";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { getGuestPlan } from "@/lib/schedule/guest-view";

export const metadata = { title: pl.nav.plan };

/**
 * Day plan: an invitation sees its own events; the shared wedding-day table QR
 * and, in the public window, anyone see all of them (the home page lists every
 * event anyway). Only steps marked visible to guests, never private notes or
 * helpers.
 */
export default async function Page() {
  await requireInfoAccess();
  const invitation = await getCurrentInvitation();
  const eventIds = invitation ? invitation.events.map((e) => e.id) : "all";
  return <GuestTimeline events={await getGuestPlan(eventIds)} />;
}
