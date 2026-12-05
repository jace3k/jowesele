import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./server";

/** Current admin session or null. Use in Server Components / Actions. */
export async function getAdminSession() {
  return auth.api.getSession({ headers: await headers() });
}

/**
 * Authoritative admin check. proxy.ts only does an optimistic cookie check;
 * every admin page, Server Action and route handler must call this.
 */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}
