import { redirect } from "next/navigation";

/** RSVP lives on the invitation page. */
export default function Page() {
  redirect("/zaproszenie");
}
