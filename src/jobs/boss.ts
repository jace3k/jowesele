import { PgBoss, type SendOptions } from "pg-boss";
import { env } from "@/lib/env";
import { jobNames, jobs, type JobName, type JobPayload } from "./definitions";

/**
 * pg-boss lives in its own Postgres schema (`pgboss`), outside Drizzle migrations.
 * The web app only produces jobs; the worker container consumes them.
 */
const globalForBoss = globalThis as unknown as { boss?: Promise<PgBoss> };

async function createBoss(): Promise<PgBoss> {
  const boss = new PgBoss({
    connectionString: env.DATABASE_URL,
    schema: "pgboss",
    max: 3,
  });
  boss.on("error", (err) => console.error("[pg-boss]", err));
  await boss.start();
  for (const name of jobNames) {
    await boss.createQueue(name, jobs[name].queue);
  }
  return boss;
}

export function getBoss(): Promise<PgBoss> {
  globalForBoss.boss ??= createBoss();
  return globalForBoss.boss;
}

/**
 * Type-safe enqueue with payload validation. Resolves to the job id, or null
 * when a singleton key rejected it as a duplicate.
 */
export async function enqueue<N extends JobName>(
  name: N,
  payload: JobPayload<N>,
  options: SendOptions = {},
) {
  const data = jobs[name].schema.parse(payload);
  return (await getBoss()).send(name, data, options);
}

/** Validated batch enqueue in one round trip (e.g. an admin broadcast). */
export async function enqueueMany<N extends JobName>(
  name: N,
  payloads: JobPayload<N>[],
) {
  if (payloads.length === 0) return;
  const schema = jobs[name].schema;
  await (
    await getBoss()
  ).insert(
    name,
    payloads.map((p) => ({ data: schema.parse(p) as object })),
  );
}
