import QRCode, { type QRCodeToStringOptions } from "qrcode";
import { env } from "@/lib/env";

/** The URL encoded in every printed invitation QR code. */
export function invitationUrl(token: string): string {
  return `https://${env.DOMAIN}/g/${token}`;
}

/** The URL encoded in the shared table QR (wedding-day photo upload). */
export function tableQrUrl(tableToken: string): string {
  return `https://${env.DOMAIN}/w/${tableToken}`;
}

const base = { errorCorrectionLevel: "Q", margin: 4 } as const;

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    ...base,
    type: "svg",
  } satisfies QRCodeToStringOptions);
}

export function qrPng(
  text: string,
  width = 1024,
  style?: { dark: string; light: string; margin?: number },
): Promise<Buffer> {
  return QRCode.toBuffer(text, {
    ...base,
    type: "png",
    width,
    ...(style && {
      margin: style.margin ?? base.margin,
      color: { dark: style.dark, light: style.light },
    }),
  });
}
