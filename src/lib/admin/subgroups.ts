import "server-only";
import { eq, notExists } from "drizzle-orm";
import { db } from "@/db";
import { invitations, invitationSubgroups } from "@/db/schema";

type Executor = Pick<typeof db, "delete" | "select">;

/** Deletes subgroups left without invitations (they have no name to keep). */
export async function pruneSubgroups(tx: Executor = db) {
  await tx
    .delete(invitationSubgroups)
    .where(
      notExists(
        tx
          .select({ id: invitations.id })
          .from(invitations)
          .where(eq(invitations.subgroupId, invitationSubgroups.id)),
      ),
    );
}
