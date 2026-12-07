import { redirect } from "next/navigation";
import { GuestTimeline } from "@/components/plan/guest-timeline";
import { pl } from "@/content/pl";
import { readGuestSession } from "@/lib/guest-session";
import { getCurrentInvitation } from "@/lib/invitation-access";
import { getGuestPlan } from "@/lib/schedule/guest-view";

export const metadata = { title: pl.nav.plan };

/**
 * Day plan for guests: an invitation sees its own events, the shared
 * wedding-day table QR sees all of them. Only steps marked visible to guests,
 * never private notes or helpers.
 */
export default async function Page() {
  const invitation = await getCurrentInvitation();
  let eventIds: string[] | "all";
  if (invitation) {
    eventIds = invitation.events.map((e) => e.id);
  } else if ((await readGuestSession())?.kind === "table") {
    eventIds = "all";
  } else {
    redirect("/");
  }
  return <GuestTimeline events={await getGuestPlan(eventIds)} />;
}
