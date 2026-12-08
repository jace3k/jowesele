// GSM 03.38 basic set plus the extension table (extension chars cost 2).
const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXT = "^{}\\[~]|€\f";

/**
 * How an SMS will be billed: GSM-7 (160 chars, 153 per part when split) or,
 * if any character falls outside it, UCS-2 (70 / 67).
 */
export function smsSegments(text: string): {
  encoding: "gsm7" | "ucs2";
  length: number;
  segments: number;
} {
  let units = 0;
  let gsm = true;
  for (const ch of text) {
    if (GSM_BASIC.includes(ch)) units += 1;
    else if (GSM_EXT.includes(ch)) units += 2;
    else {
      gsm = false;
      break;
    }
  }
  if (gsm) {
    return {
      encoding: "gsm7",
      length: units,
      segments: units <= 160 ? 1 : Math.ceil(units / 153),
    };
  }
  const length = [...text].length;
  return {
    encoding: "ucs2",
    length,
    segments: length <= 70 ? 1 : Math.ceil(length / 67),
  };
}
