import decodeHeic from "heic-decode";
import sharp from "sharp";

/**
 * HEIC/HEIF → JPEG for the photo worker. sharp's prebuilt libvips can read
 * HEIF metadata but has no HEVC decoder, so pixels come from libheif (wasm)
 * via heic-decode.
 *
 * - libheif applies the HEIF rotation/mirror boxes, so the pixels are already
 *   upright (iPhones put orientation there, not in EXIF).
 * - libheif returns raw RGBA without the colour profile. iPhones shoot in
 *   Display P3, so the original ICC is spliced back into the JPEG; sharp then
 *   converts to sRGB instead of showing P3 numbers as sRGB (washed-out colours).
 * - iOS 18 HDR gain maps (`tmap` brand) are ignored: only the SDR base image
 *   is decoded.
 */

/** 48 MP iPhone "HEIF Max" is ~49 M; anything far bigger is not a phone photo. */
const MAX_HEIC_PIXELS = 100_000_000;

export async function heicToJpeg(input: Buffer): Promise<Buffer> {
  // Header-only read: dimensions and ICC without decoding pixels.
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height) throw new Error("HEIC: no dimensions");
  if (meta.width * meta.height > MAX_HEIC_PIXELS) {
    throw new Error(`HEIC too large: ${meta.width}×${meta.height}`);
  }

  const { width, height, data } = await decodeHeic({ buffer: input });
  const jpeg = await sharp(
    Buffer.from(data.buffer, data.byteOffset, data.length),
    {
      raw: { width, height, channels: 4 },
    },
  )
    .removeAlpha()
    .jpeg({ quality: 95, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return meta.icc ? withJpegIcc(jpeg, meta.icc) : jpeg;
}

const ICC_SIG = Buffer.from("ICC_PROFILE\0", "latin1");
/** 0xFFFF segment length − 2 length bytes − 12 signature − 2 sequence bytes. */
const ICC_CHUNK = 65_519;

/** Inserts an ICC profile as APP2 `ICC_PROFILE` segment(s) right after SOI. */
export function withJpegIcc(jpeg: Buffer, icc: Buffer): Buffer {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error("not a JPEG");
  const count = Math.ceil(icc.length / ICC_CHUNK);
  if (count > 255) throw new Error("ICC profile too large");
  const segments: Buffer[] = [];
  for (let i = 0; i < count; i++) {
    const chunk = icc.subarray(i * ICC_CHUNK, (i + 1) * ICC_CHUNK);
    const header = Buffer.alloc(4);
    header[0] = 0xff;
    header[1] = 0xe2;
    header.writeUInt16BE(2 + ICC_SIG.length + 2 + chunk.length, 2);
    segments.push(header, ICC_SIG, Buffer.from([i + 1, count]), chunk);
  }
  return Buffer.concat([jpeg.subarray(0, 2), ...segments, jpeg.subarray(2)]);
}
