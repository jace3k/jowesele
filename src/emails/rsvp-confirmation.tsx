import { Text } from "react-email";
import { pl } from "../content/pl";
import { GuestEmail, textStyle } from "./_components/layout";

export interface RsvpConfirmationProps {
  salutation: string;
  coupleNames: string;
  summaryLines: string[];
  /** Formatted RSVP deadline, or null when there is none. */
  deadline: string | null;
  /** The household's own invitation link (/g/[token]). */
  link: string;
}

const t = pl.notifications.confirmation;

/** Polish RSVP confirmation email. Rendered with react-email in the worker. */
export default function RsvpConfirmation({
  salutation,
  coupleNames,
  summaryLines,
  deadline,
  link,
}: RsvpConfirmationProps) {
  return (
    <GuestEmail
      preview={t.preview}
      salutation={salutation}
      link={link}
      coupleNames={coupleNames}
    >
      <Text style={textStyle}>{t.intro}</Text>
      {summaryLines.map((line) => (
        <Text key={line} style={{ ...textStyle, margin: "4px 0 4px 12px" }}>
          • {line}
        </Text>
      ))}
      <Text style={textStyle}>
        {deadline ? t.changeUntil(deadline) : t.change}
      </Text>
    </GuestEmail>
  );
}

RsvpConfirmation.PreviewProps = {
  salutation: "Drodzy Anno i Piotrze",
  coupleNames: "Ola i Kuba",
  summaryLines: [
    "Anna: Ślub – będzie, Wesele – będzie",
    "Piotr: Ślub – będzie, Wesele – nie będzie",
  ],
  deadline: "15 maja 2027",
  link: "http://localhost:3000/g/AAAAAAAAAAAAAAAAAAAAAA",
} satisfies RsvpConfirmationProps;
