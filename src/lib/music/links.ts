/**
 * Streaming links pasted by guests are reduced to a platform + track id; the
 * raw URL is never stored or fetched (no oEmbed, no embeds, no third-party
 * requests). We rebuild a canonical outbound link when displaying.
 */
export const SONG_PLATFORMS = [
  "spotify",
  "youtube",
  "tidal",
  "apple_music",
] as const;
export type SongPlatform = (typeof SONG_PLATFORMS)[number];

export type SongLink = { platform: SongPlatform; id: string };

const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const DIGITS = /^\d{1,15}$/;

function host(u: URL): string {
  return u.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
}

/** Path segments without empty parts, e.g. "/intl-pl/track/x" → ["intl-pl","track","x"]. */
function segments(u: URL): string[] {
  return u.pathname.split("/").filter(Boolean);
}

/**
 * Parses a pasted link. Returns null for anything that isn't a single track on
 * a supported platform (short links like spotify.link can't be resolved
 * without a request, so they are rejected too).
 */
export function parseSongLink(raw: string): SongLink | null {
  const value = raw.trim();
  if (!value || value.length > 500) return null;

  // spotify:track:<id>
  const uri = /^spotify:track:([A-Za-z0-9]{22})$/.exec(value);
  if (uri) return { platform: "spotify", id: uri[1]! };

  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const h = host(u);
  const seg = segments(u);

  if (h === "open.spotify.com" || h === "play.spotify.com") {
    const i = seg.indexOf("track");
    const id = i >= 0 ? seg[i + 1] : undefined;
    return id && SPOTIFY_ID.test(id) ? { platform: "spotify", id } : null;
  }

  if (h === "youtu.be") {
    const id = seg[0];
    return id && YOUTUBE_ID.test(id) ? { platform: "youtube", id } : null;
  }
  if (h === "youtube.com" || h === "music.youtube.com") {
    const id =
      seg[0] === "watch"
        ? u.searchParams.get("v")
        : seg[0] === "shorts" || seg[0] === "live" || seg[0] === "embed"
          ? seg[1]
          : null;
    return id && YOUTUBE_ID.test(id) ? { platform: "youtube", id } : null;
  }

  if (h === "tidal.com" || h === "listen.tidal.com") {
    const i = seg.indexOf("track");
    const id = i >= 0 ? seg[i + 1] : undefined;
    return id && DIGITS.test(id) ? { platform: "tidal", id } : null;
  }

  if (h === "music.apple.com" || h === "itunes.apple.com") {
    // Album links point at a track with ?i=<id>; song links end with the id.
    const i = u.searchParams.get("i");
    if (i && DIGITS.test(i)) return { platform: "apple_music", id: i };
    if (seg.includes("song")) {
      const id = seg.at(-1);
      return id && DIGITS.test(id) ? { platform: "apple_music", id } : null;
    }
    return null;
  }

  return null;
}

/** Re-checks a stored platform + id before building a link from it. */
export function isValidSongLink(platform: SongPlatform, id: string): boolean {
  switch (platform) {
    case "spotify":
      return SPOTIFY_ID.test(id);
    case "youtube":
      return YOUTUBE_ID.test(id);
    case "tidal":
    case "apple_music":
      return DIGITS.test(id);
  }
}

/** Canonical outbound URL (opened by the guest/DJ, never fetched by us). */
export function songLinkUrl(platform: SongPlatform, id: string): string | null {
  if (!isValidSongLink(platform, id)) return null;
  switch (platform) {
    case "spotify":
      return `https://open.spotify.com/track/${id}`;
    case "youtube":
      return `https://www.youtube.com/watch?v=${id}`;
    case "tidal":
      return `https://tidal.com/track/${id}`;
    case "apple_music":
      return `https://music.apple.com/pl/song/${id}`;
  }
}

export function linkOf(row: {
  linkPlatform: SongPlatform | null;
  linkId: string | null;
}): string | null {
  return row.linkPlatform && row.linkId
    ? songLinkUrl(row.linkPlatform, row.linkId)
    : null;
}
