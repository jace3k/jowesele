import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "react-email";

export interface RsvpConfirmationProps {
  salutation: string;
  coupleNames: string;
  summaryLines: string[];
  appUrl: string;
}

/** Polish RSVP confirmation email. Rendered with @react-email/render in the worker. */
export default function RsvpConfirmation({
  salutation,
  coupleNames,
  summaryLines,
  appUrl,
}: RsvpConfirmationProps) {
  return (
    <Html lang="pl">
      <Head />
      <Preview>Dziękujemy za potwierdzenie obecności</Preview>
      <Body
        style={{ fontFamily: "Georgia, serif", backgroundColor: "#faf7f2" }}
      >
        <Container style={{ padding: "24px", maxWidth: "560px" }}>
          <Heading as="h1">{salutation},</Heading>
          <Text>dziękujemy za odpowiedź! Oto, co zapisaliśmy:</Text>
          {summaryLines.map((line) => (
            <Text key={line}>• {line}</Text>
          ))}
          <Text>
            Odpowiedź możesz zmienić do terminu podanego na stronie:{" "}
            <a href={appUrl}>{appUrl}</a>
          </Text>
          <Text>
            Do zobaczenia!
            <br />
            {coupleNames}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

RsvpConfirmation.PreviewProps = {
  salutation: "Drodzy Anno i Piotrze",
  coupleNames: "Ola i Kuba",
  summaryLines: [
    "Anna – ślub i wesele: będzie",
    "Piotr – ślub i wesele: będzie",
  ],
  appUrl: "http://localhost:3000",
} satisfies RsvpConfirmationProps;

// TODO(emails): rsvp-reminder.tsx, announcement.tsx, thank-you.tsx
