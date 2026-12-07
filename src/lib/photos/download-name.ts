import path from "node:path";
import { APP_TIME_ZONE } from "@/lib/dates";
import { slugify } from "@/lib/slug";

const stampFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** "2027-09-04_153207" in Warsaw time, so files sort in the order of the day. */
function stamp(d: Date): string {
  const p = Object.fromEntries(
    stampFmt.formatToParts(d).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}_${p.hour}${p.minute}${p.second}`;
}

/** Download name of an original: `2027-09-04_153207_ania-i-tomek_3f9a1c2b.heic`. */
export function originalDownloadName(row: {
  id: string;
  originalPath: string;
  createdAt: Date;
  uploader: string | null;
}): string {
  const ext = path.extname(row.originalPath);
  const who = slugify(row.uploader ?? "", "gosc");
  return `${stamp(row.createdAt)}_${who}_${row.id.slice(0, 8)}${ext}`;
}
