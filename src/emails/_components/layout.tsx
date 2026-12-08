import type { ReactNode } from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Text,
} from "react-email";
import { pl } from "../../content/pl";

const ink = "#1d3b31";
const moss = "#3d6b55";

export const textStyle = {
  color: ink,
  fontSize: "17px",
  lineHeight: "1.55",
};

/**
 * Shared frame of guest e-mails: invitation colours, a salutation heading,
 * the body, a big button to the household's invitation, the couple's
 * sign-off and the consent footer.
 */
export function GuestEmail({
  preview,
  salutation,
  link,
  signOff = pl.notifications.signOff,
  coupleNames,
  children,
}: {
  preview: string;
  salutation: string;
  link: string;
  signOff?: string;
  coupleNames: string;
  children: ReactNode;
}) {
  return (
    <Html lang="pl">
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          backgroundColor: "#faf7f2",
          margin: 0,
        }}
      >
        <Container style={{ padding: "24px", maxWidth: "560px" }}>
          <Heading
            as="h1"
            style={{ color: ink, fontSize: "24px", fontWeight: "normal" }}
          >
            {salutation},
          </Heading>
          {children}
          <Button
            href={link}
            style={{
              backgroundColor: moss,
              color: "#ffffff",
              borderRadius: "999px",
              padding: "14px 28px",
              fontSize: "17px",
              margin: "8px 0 16px",
            }}
          >
            {pl.notifications.openInvitation}
          </Button>
          <Text style={{ ...textStyle, fontSize: "15px" }}>{link}</Text>
          <Text style={textStyle}>
            {signOff}
            <br />
            {coupleNames}
          </Text>
          <Hr style={{ borderColor: "#d8b462" }} />
          <Text style={{ color: "#4b5d55", fontSize: "13px" }}>
            {pl.notifications.footer}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
