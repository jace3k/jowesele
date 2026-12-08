import { Text } from "react-email";
import { pl } from "../content/pl";
import { GuestEmail, textStyle } from "./_components/layout";

export interface ThankYouProps {
  salutation: string;
  coupleNames: string;
  /** The household's own invitation link (/g/[token]). */
  link: string;
}

const t = pl.notifications.thankYou;

/** After the wedding: thanks, with the way back to photos and guestbook. */
export default function ThankYou({
  salutation,
  coupleNames,
  link,
}: ThankYouProps) {
  return (
    <GuestEmail
      preview={t.preview}
      salutation={salutation}
      link={link}
      signOff={t.signOff}
      coupleNames={coupleNames}
    >
      <Text style={textStyle}>{t.body}</Text>
    </GuestEmail>
  );
}

ThankYou.PreviewProps = {
  salutation: "Drodzy Anno i Piotrze",
  coupleNames: "Ola i Kuba",
  link: "http://localhost:3000/g/AAAAAAAAAAAAAAAAAAAAAA",
} satisfies ThankYouProps;
