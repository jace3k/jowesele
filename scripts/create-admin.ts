import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, pgClient } from "@/db";
import { adminAccounts, adminUsers } from "@/db/schema";
import { hashPassword } from "@/lib/auth/password";

/**
 * Create or reset an admin account (no public sign-up exists).
 *   pnpm admin:create                                  (interactive)
 *   pnpm admin:create --email a@b.pl --name Ola        (password asked interactively)
 * Production: docker compose run --rm wesele-app node dist/create-admin.mjs
 * Writes rows in the Better Auth shape: admin_users + admin_accounts (provider_id='credential').
 */
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .flatMap((a, i, all) =>
      a.startsWith("--") ? [[a.slice(2), all[i + 1] ?? ""]] : [],
    ),
);

const rl = createInterface({ input: stdin, output: stdout });
const email = z
  .email()
  .parse((args.email || (await rl.question("E-mail: "))).trim().toLowerCase());
const name = (args.name || (await rl.question("Imię: "))).trim() || email;
const password =
  process.env.ADMIN_PASSWORD || (await rl.question("Hasło (min. 12 znaków): "));
rl.close();

if (password.length < 12)
  throw new Error("Password must be at least 12 characters");

const passwordHash = await hashPassword(password);

await db.transaction(async (tx) => {
  const [existing] = await tx
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email));
  const user =
    existing ??
    (
      await tx
        .insert(adminUsers)
        .values({ email, name, emailVerified: true })
        .returning()
    )[0];
  if (!user) throw new Error("failed to create user");

  await tx.delete(adminAccounts).where(eq(adminAccounts.userId, user.id));
  await tx.insert(adminAccounts).values({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: passwordHash,
  });
  console.info(`${existing ? "Updated" : "Created"} admin ${email}`);
});

await pgClient.end();
