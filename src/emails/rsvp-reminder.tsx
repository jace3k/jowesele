import { Text } from "react-email";
import { pl } from "../content/pl";
import { GuestEmail, textStyle } from "./_components/layout";

export interface RsvpReminderProps {
  salutation: string;
  coupleNames: string;
  weddingDate: string;
  deadline: string;
  /** The household's own invitation link (/g/[token]). */
  link: string;
}

const t = pl.notifications.reminder;

/** Reminder for households that haven't answered before the RSVP deadline. */
export default function RsvpReminder({
  salutation,
  coupleNames,
  weddingDate,
  deadline,
  link,
}: RsvpReminderProps) {
  return (
    <GuestEmail
      preview={t.preview}
      salutation={salutation}
      link={link}
      coupleNames={coupleNames}
    >
      <Text style={textStyle}>{t.body(weddingDate, deadline)}</Text>
    </GuestEmail>
  );
}

RsvpReminder.PreviewProps = {
  salutation: "Drodzy Anno i Piotrze",
  coupleNames: "Ola i Kuba",
  weddingDate: "12 czerwca 2027",
  deadline: "15 maja 2027",
  link: "http://localhost:3000/g/AAAAAAAAAAAAAAAAAAAAAA",
} satisfies RsvpReminderProps;
