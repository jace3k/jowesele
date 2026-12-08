import type { AdminSongQuery } from "@/lib/music/queries";

/** The admin song list view as kept in the URL (shared by server and client). */
export type SongView = Omit<AdminSongQuery, "page">;

export const DEFAULT_VIEW: SongView = {
  filter: "all",
  kind: "all",
  dj: "all",
  sort: "votes",
  q: "",
};

export function songsHref(view: SongView, page = 1): string {
  const sp = new URLSearchParams();
  if (view.filter !== DEFAULT_VIEW.filter) sp.set("status", view.filter);
  if (view.kind !== "all") sp.set("kind", view.kind);
  if (view.dj !== "all") sp.set("dj", view.dj);
  if (view.sort !== DEFAULT_VIEW.sort) sp.set("sort", view.sort);
  if (view.q) sp.set("q", view.q);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/admin/muzyka?${qs}` : "/admin/muzyka";
}
