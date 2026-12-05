import { sql } from "drizzle-orm";
import { db } from "@/db";

/** Liveness + readiness (DB round-trip). Used by the Docker healthcheck and uptime monitors. */
export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[health] db check failed", err);
    return Response.json(
      { status: "error", db: "unreachable" },
      { status: 503 },
    );
  }
}
